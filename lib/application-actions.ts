"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { auth } from "@/auth";
import { ApplicationStatus } from "@/app/generated/prisma/enums";
import { genericErrorMessage, reportError } from "@/lib/errors";
import { NOTES_MAX } from "@/lib/limits";
import { prisma } from "@/lib/prisma";
import { optionalHttpUrl } from "@/lib/validation";

const APPLICATION_FIELDS = ["company", "role", "status", "location", "salary", "jobUrl", "notes"] as const;
export type ApplicationField = (typeof APPLICATION_FIELDS)[number];

export type ApplicationActionState = {
  error?: string;
  fieldErrors?: Partial<Record<ApplicationField, string>>;
  /** Submitted values, returned on failure so the form can keep the user's input. */
  values?: Partial<Record<ApplicationField, string>>;
  success?: boolean;
} | null;

/** Result of a mutation that is not tied to a form. */
export type MutationResult = { ok: true } | { ok: false; error: string };

const createApplicationSchema = z.object({
  company: z.string().trim().min(1, "Company name is required.").max(120, "Use 120 characters or fewer."),
  role: z.string().trim().min(1, "Role title is required.").max(120, "Use 120 characters or fewer."),
  status: z.nativeEnum(ApplicationStatus, { message: "Choose a valid status." }),
  location: z.string().trim().max(120, "Use 120 characters or fewer."),
  salary: z.string().trim().max(80, "Use 80 characters or fewer."),
  jobUrl: optionalHttpUrl,
  notes: z.string().trim().max(NOTES_MAX, `Notes can be up to ${NOTES_MAX.toLocaleString("en-US")} characters.`),
});

const idSchema = z.string().min(1).max(64);

async function requireUserId(): Promise<string> {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }
  return session.user.id;
}

function readField(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

export async function createJobApplication(
  _prevState: ApplicationActionState,
  formData: FormData
): Promise<ApplicationActionState> {
  const userId = await requireUserId();

  const values = Object.fromEntries(
    APPLICATION_FIELDS.map((field) => [field, readField(formData, field)])
  ) as Record<ApplicationField, string>;
  if (!values.status) values.status = ApplicationStatus.APPLIED;

  const parsed = createApplicationSchema.safeParse(values);
  if (!parsed.success) {
    const fieldErrors: Partial<Record<ApplicationField, string>> = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0] as ApplicationField;
      fieldErrors[field] ??= issue.message;
    }
    return { error: "Please fix the highlighted fields.", fieldErrors, values };
  }

  const data = parsed.data;
  try {
    await prisma.jobApplication.create({
      data: {
        userId,
        company: data.company,
        role: data.role,
        status: data.status,
        location: data.location || null,
        salary: data.salary || null,
        jobUrl: data.jobUrl || null,
        notes: data.notes || null,
      },
    });
  } catch (error) {
    const ref = reportError(error, { action: "createJobApplication", userId });
    return { error: genericErrorMessage(ref), values };
  }

  revalidatePath("/dashboard");
  return { success: true };
}

export async function updateJobApplicationStatus(
  applicationId: string,
  status: ApplicationStatus
): Promise<MutationResult> {
  const userId = await requireUserId();
  const parsedId = idSchema.safeParse(applicationId);
  const parsedStatus = z.nativeEnum(ApplicationStatus).safeParse(status);
  if (!parsedId.success || !parsedStatus.success) {
    return { ok: false, error: "That status change isn't valid." };
  }

  try {
    const result = await prisma.jobApplication.updateMany({
      where: { id: parsedId.data, userId },
      data: { status: parsedStatus.data },
    });
    if (result.count === 0) return { ok: false, error: "That application no longer exists." };
  } catch (error) {
    const ref = reportError(error, { action: "updateJobApplicationStatus", userId });
    return { ok: false, error: genericErrorMessage(ref) };
  }

  revalidatePath("/dashboard");
  return { ok: true };
}

export async function deleteJobApplication(applicationId: string): Promise<MutationResult> {
  const userId = await requireUserId();
  const parsedId = idSchema.safeParse(applicationId);
  if (!parsedId.success) return { ok: false, error: "That application couldn't be found." };

  try {
    await prisma.jobApplication.deleteMany({
      where: { id: parsedId.data, userId },
    });
  } catch (error) {
    const ref = reportError(error, { action: "deleteJobApplication", userId });
    return { ok: false, error: genericErrorMessage(ref) };
  }

  revalidatePath("/dashboard");
  return { ok: true };
}
