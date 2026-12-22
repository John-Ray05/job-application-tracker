import { describe, expect, it } from "vitest";
import { extractResumeText, detectResumeKind } from "@/lib/resume-parsing";

/** Builds a minimal one-page PDF containing `text`, with a correct cross-reference table. */
function makePdf(text: string): Buffer {
  const stream = `BT /F1 12 Tf 72 720 Td (${text}) Tj ET`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((body, i) => {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("");
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(pdf, "latin1");
}

describe("PDF resume parsing", () => {
  it("extracts text through the lazily loaded pdf-parse + canvas setup", async () => {
    const pdf = makePdf("Jane Doe Full-Stack Engineer");
    expect(detectResumeKind(pdf, "resume.pdf")).toBe("pdf");
    const text = await extractResumeText(pdf, "pdf");
    expect(text).toContain("Jane Doe Full-Stack Engineer");
  }, 30_000); // first load of pdf.js and its worker is slow
});
