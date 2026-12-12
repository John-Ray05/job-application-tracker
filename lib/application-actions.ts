"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { auth } from "@/auth";
import { ApplicationStatus } from "@/app/generated/prisma/enums";
import { prisma } from "@/lib/prisma";

export type ApplicationActionState = {
  error?: string;
  success?: boolean;
} | null;

const createApplicationSchema = z.object({
  company: z.string().min(1, "Company name is required.").max(120).trim(),
  role: z.string().min(1, "Role title is required.").max(120).trim(),
  status: z.nativeEnum(ApplicationStatus).default(ApplicationStatus.APPLIED),
  location: z.string().max(120).trim().optional().or(z.literal("")),
  salary: z.string().max(80).trim().optional().or(z.literal("")),
  jobUrl: z
    .string()
    .url("Please enter a valid URL (including https://).")
    .trim()
    .optional()
    .or(z.literal("")),
  notes: z.string().max(2000).trim().optional().or(z.literal("")),
});

async function requireUserId(): Promise<string> {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }
  return session.user.id;
}

export async function createJobApplication(
  _prevState: ApplicationActionState,
  formData: FormData
): Promise<ApplicationActionState> {
  const userId = await requireUserId();

  const parsed = createApplicationSchema.safeParse({
    company: formData.get("company"),
    role: formData.get("role"),
    status: formData.get("status") ?? ApplicationStatus.APPLIED,
    location: formData.get("location") ?? "",
    salary: formData.get("salary") ?? "",
    jobUrl: formData.get("jobUrl") ?? "",
    notes: formData.get("notes") ?? "",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid application data." };
  }

  const data = parsed.data;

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

  revalidatePath("/dashboard");
  return { success: true };
}

export async function updateJobApplicationStatus(
  applicationId: string,
  status: ApplicationStatus
): Promise<void> {
  const userId = await requireUserId();
  const parsedStatus = z.nativeEnum(ApplicationStatus).safeParse(status);
  if (!parsedStatus.success) {
    return;
  }

  await prisma.jobApplication.updateMany({
    where: { id: applicationId, userId },
    data: { status: parsedStatus.data },
  });

  revalidatePath("/dashboard");
}

export async function deleteJobApplication(applicationId: string): Promise<void> {
  const userId = await requireUserId();

  await prisma.jobApplication.deleteMany({
    where: { id: applicationId, userId },
  });

  revalidatePath("/dashboard");
}
