"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { PDFParse } from "pdf-parse";
import mammoth from "mammoth";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export type ResumeActionState = { error?: string; success?: string } | null;
export type CoverLetterActionState = { error?: string; letter?: string } | null;

async function requireUserId() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  return session.user.id;
}

export async function importResume(
  _previous: ResumeActionState,
  formData: FormData
): Promise<ResumeActionState> {
  const userId = await requireUserId();
  const file = formData.get("resume");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a resume file to import." };
  if (file.size > 5 * 1024 * 1024) return { error: "Resume files must be 5 MB or smaller." };

  const name = file.name.toLowerCase();
  let text = "";
  try {
    if (name.endsWith(".pdf") || file.type === "application/pdf") {
      const parser = new PDFParse({ data: Buffer.from(await file.arrayBuffer()) });
      try { text = (await parser.getText()).text; } finally { await parser.destroy(); }
    } else if (name.endsWith(".docx") || file.type.includes("wordprocessingml")) {
      text = (await mammoth.extractRawText({ buffer: Buffer.from(await file.arrayBuffer()) })).value;
    } else if (/\.(txt|md|markdown)$/.test(name) || file.type.startsWith("text/")) {
      text = await file.text();
    } else {
      return { error: "Use a PDF, DOCX, TXT, or Markdown resume." };
    }
  } catch {
    return { error: "We couldn't read that file. Try a text-based PDF or DOCX." };
  }
  text = text.replace(/\u0000/g, "").trim();
  if (text.length < 80) return { error: "We couldn't find enough text. Try a text-based resume file." };
  if (text.length > 40_000) return { error: "The extracted resume is too long (maximum 40,000 characters)." };

  try {
    await prisma.user.update({ where: { id: userId }, data: { resumeText: text, resumeFileName: file.name.slice(0, 255) } });
  } catch {
    return { error: "The resume was read but could not be saved. Check the database connection and run `npx prisma db push` if the schema has not been synced." };
  }
  revalidatePath("/dashboard");
  return { success: `Imported ${file.name}` };
}

const draftSchema = z.object({
  applicationId: z.string().min(1),
  jobDescription: z.string().trim().min(100, "Paste the full job description (at least 100 characters). ").max(12_000),
});

const saveDraftSchema = z.object({
  applicationId: z.string().min(1),
  jobDescription: z.string().max(12_000),
  coverLetter: z.string().max(10_000),
});

export async function saveCoverLetterDraft(formData: FormData): Promise<void> {
  const userId = await requireUserId();
  const parsed = saveDraftSchema.safeParse({
    applicationId: formData.get("applicationId"),
    jobDescription: formData.get("jobDescription") ?? "",
    coverLetter: formData.get("coverLetter") ?? "",
  });
  if (!parsed.success) return;
  await prisma.jobApplication.updateMany({
    where: { id: parsed.data.applicationId, userId },
    data: { jobDescription: parsed.data.jobDescription, coverLetter: parsed.data.coverLetter },
  });
}

export async function draftCoverLetter(
  _previous: CoverLetterActionState,
  formData: FormData
): Promise<CoverLetterActionState> {
  const userId = await requireUserId();
  const parsed = draftSchema.safeParse({
    applicationId: formData.get("applicationId"),
    jobDescription: formData.get("jobDescription"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the job description." };
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return { error: "AI drafting is not configured yet. Add GEMINI_API_KEY to the server environment." };

  const [user, application] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { resumeText: true } }),
    prisma.jobApplication.findFirst({ where: { id: parsed.data.applicationId, userId }, select: { company: true, role: true } }),
  ]);
  if (!application) return { error: "That application could not be found." };
  if (!user?.resumeText) return { error: "Import your resume first, then try again." };

  try {
    const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent", {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: "Write a concise, polished cover letter draft (about 250 words) tailored to the job description using only facts supported by the resume. Do not invent experience, metrics, or qualifications. Use a professional but natural tone. Return only the letter text, with no markdown fences or commentary." }] },
        contents: [{ role: "user", parts: [{ text: `Role: ${application.role}\nCompany: ${application.company}\n\nRESUME:\n${user.resumeText.slice(0, 20_000)}\n\nJOB DESCRIPTION:\n${parsed.data.jobDescription}` }] }],
        generationConfig: { maxOutputTokens: 600, temperature: 0.5, thinkingConfig: { thinkingLevel: "minimal" } },
      }),
      signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok) {
      if (response.status === 429) return { error: "The free AI quota is temporarily busy. Please try again later." };
      return { error: "The AI service couldn't draft this letter right now. Please try again." };
    }
    const result = await response.json();
    const letter = result.candidates?.[0]?.content?.parts?.map((part: { text?: string }) => part.text ?? "").join("").trim();
    if (!letter) return { error: "The AI returned an empty draft. Please try again." };
    try {
      await prisma.jobApplication.updateMany({
        where: { id: parsed.data.applicationId, userId },
        data: { jobDescription: parsed.data.jobDescription, coverLetter: letter },
      });
    } catch {
      return { letter, error: "Draft created, but couldn't save it to the database. Run `npx prisma db push` and try again." };
    }
    return { letter };
  } catch {
    return { error: "Couldn't reach the AI service. Check your connection and try again." };
  }
}
