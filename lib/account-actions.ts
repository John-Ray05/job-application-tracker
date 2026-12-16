"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { auth, signOut } from "@/auth";
import { genericErrorMessage, reportError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { RATE_LIMITS, checkRateLimit, clearRateLimit, consumeRateLimit } from "@/lib/rate-limit";
import { SettingsUnavailableError, bumpTokenVersion, setAiConsent } from "@/lib/user-settings";

export type AccountResult = { ok: true } | { ok: false; error: string };
export type DeleteAccountState = { error?: string } | null;

const SETTINGS_UNAVAILABLE = "This setting isn't available yet. Please try again later.";

async function requireUserId(): Promise<string> {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  return session.user.id;
}

async function runSettingsChange(action: string, userId: string, change: () => Promise<void>): Promise<AccountResult> {
  try {
    await change();
  } catch (error) {
    if (error instanceof SettingsUnavailableError) {
      const ref = reportError(error, { action, userId });
      return { ok: false, error: `${SETTINGS_UNAVAILABLE} (Reference: ${ref})` };
    }
    const ref = reportError(error, { action, userId });
    return { ok: false, error: genericErrorMessage(ref) };
  }
  revalidatePath("/dashboard");
  revalidatePath("/settings");
  return { ok: true };
}

export async function grantAiConsent(): Promise<AccountResult> {
  const userId = await requireUserId();
  return runSettingsChange("grantAiConsent", userId, () => setAiConsent(userId, true));
}

export async function revokeAiConsent(): Promise<AccountResult> {
  const userId = await requireUserId();
  return runSettingsChange("revokeAiConsent", userId, () => setAiConsent(userId, false));
}

export async function deleteResume(): Promise<AccountResult> {
  const userId = await requireUserId();
  return runSettingsChange("deleteResume", userId, async () => {
    await prisma.user.update({
      where: { id: userId },
      data: { resumeText: null, resumeFileName: null },
      select: { id: true },
    });
  });
}

/** Revokes every session for this user, including this one. */
export async function signOutEverywhere(): Promise<AccountResult> {
  const userId = await requireUserId();
  const result = await runSettingsChange("signOutEverywhere", userId, () => bumpTokenVersion(userId));
  if (!result.ok) return result;
  await signOut({ redirectTo: "/login" });
  return result;
}

/**
 * Permanently deletes the account and all its data (applications, resume, OAuth links).
 * Password users must re-enter their password; OAuth-only users must type their email.
 */
export async function deleteAccount(_prev: DeleteAccountState, formData: FormData): Promise<DeleteAccountState> {
  const userId = await requireUserId();
  const failureKey = `delete:fail:${userId}`;
  const limit = await checkRateLimit(failureKey, RATE_LIMITS.loginFailuresPerAccount);
  if (!limit.ok) return { error: "Too many incorrect attempts. Please wait 15 minutes and try again." };

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { email: true, passwordHash: true },
  });
  if (!user) redirect("/login");

  const confirmation = formData.get("confirmation");
  const confirmed =
    typeof confirmation === "string" &&
    (user.passwordHash
      ? await bcrypt.compare(confirmation, user.passwordHash)
      : confirmation.trim().toLowerCase() === user.email.toLowerCase());

  if (!confirmed) {
    await consumeRateLimit(failureKey, RATE_LIMITS.loginFailuresPerAccount);
    return { error: user.passwordHash ? "That password is incorrect." : "That email doesn't match your account." };
  }

  try {
    await prisma.user.delete({ where: { id: userId }, select: { id: true } });
  } catch (error) {
    const ref = reportError(error, { action: "deleteAccount", userId });
    return { error: genericErrorMessage(ref) };
  }
  await clearRateLimit(failureKey);
  console.info(JSON.stringify({ level: "info", event: "account_deleted", userId, at: new Date().toISOString() }));

  await signOut({ redirectTo: "/?deleted=1" });
  return null;
}
