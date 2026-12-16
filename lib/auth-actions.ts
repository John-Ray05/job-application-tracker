"use server";

import bcrypt from "bcryptjs";
import { AuthError, CredentialsSignin } from "next-auth";
import { z } from "zod";
import { signIn, signOut } from "@/auth";
import { genericErrorMessage, reportError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { RATE_LIMITS, consumeRateLimit, currentClientIp, formatRetryAfter } from "@/lib/rate-limit";

export type AuthActionState = {
  error?: string;
  /** Non-secret submitted values, returned on failure so the form keeps them. Never includes the password. */
  values?: { name?: string; email?: string };
} | null;

const BCRYPT_MAX_BYTES = 72;

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Please enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(80, "Name must be 80 characters or fewer."),
  email: z.string().trim().toLowerCase().email("Please enter a valid email address."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    // bcrypt ignores everything after 72 bytes, so longer passwords would be silently truncated.
    .refine((value) => new TextEncoder().encode(value).length <= BCRYPT_MAX_BYTES, "Password must be 72 bytes or fewer (about 72 characters)."),
});

function sanitizeCallbackUrl(rawUrl: FormDataEntryValue | string | null | undefined): string {
  if (typeof rawUrl !== "string") {
    return "/dashboard";
  }
  if (rawUrl.startsWith("/") && !rawUrl.startsWith("//") && !rawUrl.startsWith("/\\")) {
    return rawUrl;
  }
  return "/dashboard";
}

function text(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

export async function loginWithCredentials(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const values = { email: text(formData, "email") };
  const parsed = loginSchema.safeParse({
    email: values.email,
    password: text(formData, "password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid credentials.", values };
  }

  const redirectTo = sanitizeCallbackUrl(formData.get("callbackUrl"));

  try {
    await signIn("credentials", {
      email: parsed.data.email,
      password: parsed.data.password,
      redirectTo,
    });
    return null;
  } catch (error) {
    if (error instanceof AuthError) {
      if (error.type === "CredentialsSignin") {
        if ((error as CredentialsSignin).code === "too_many_attempts") {
          return { error: "Too many sign-in attempts. Please wait 15 minutes and try again.", values };
        }
        return { error: "Invalid email or password.", values };
      }
      const ref = reportError(error, { action: "loginWithCredentials", type: error.type });
      return { error: genericErrorMessage(ref), values };
    }
    throw error;
  }
}

export async function registerUser(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const values = { name: text(formData, "name"), email: text(formData, "email") };

  const parsed = registerSchema.safeParse({ ...values, password: text(formData, "password") });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input.", values };
  }

  const limit = await consumeRateLimit(`register:ip:${await currentClientIp()}`, RATE_LIMITS.registerPerIp);
  if (!limit.ok) {
    return { error: `Too many sign-up attempts. Please try again in ${formatRetryAfter(limit.retryAfterSeconds)}.`, values };
  }

  const { name, email, password } = parsed.data;

  try {
    const existingUser = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    // TODO(SEC-05): once email verification exists, respond identically for new and existing emails.
    if (existingUser) {
      return { error: "An account with this email already exists.", values };
    }

    const passwordHash = await bcrypt.hash(password, 12);
    await prisma.user.create({
      data: { name, email, passwordHash },
      select: { id: true },
    });
  } catch (error) {
    const ref = reportError(error, { action: "registerUser" });
    return { error: genericErrorMessage(ref), values };
  }

  try {
    await signIn("credentials", {
      email,
      password,
      redirectTo: "/dashboard",
    });
    return null;
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: "Your account was created. Please sign in.", values };
    }
    throw error;
  }
}

export async function loginWithOAuth(formData: FormData): Promise<void> {
  const provider = formData.get("provider");
  if (provider !== "google" && provider !== "github") {
    return;
  }

  const redirectTo = sanitizeCallbackUrl(formData.get("callbackUrl"));
  await signIn(provider, { redirectTo });
}

export async function logoutUser(): Promise<void> {
  await signOut({ redirectTo: "/login" });
}
