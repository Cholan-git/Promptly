import type { ParsedSpecification } from "@/types";

export function parseSpecification(raw: string): ParsedSpecification | null {
  try {
    const parsed = JSON.parse(raw) as Partial<ParsedSpecification>;
    if (parsed && Array.isArray(parsed.sections)) {
      return {
        summary: typeof parsed.summary === "string" ? parsed.summary : "",
        sections: parsed.sections.map((sec, sIdx) => ({
          key: sec.key || `section_${sIdx + 1}`,
          title: sec.title || `Section ${sIdx + 1}`,
          items: Array.isArray(sec.items)
            ? sec.items.map((item, iIdx) => ({
                id: item.id || `${sec.key || sIdx}-${iIdx + 1}`,
                text: item.text || "",
                source: item.source === "confirmed" ? "confirmed" : "assumption",
              }))
            : [],
        })),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function specificationToMarkdown(spec: ParsedSpecification, projectName: string): string {
  const lines: string[] = [`# Project Specification: ${projectName}`, ""];
  if (spec.summary) {
    lines.push(spec.summary, "");
  }
  for (const section of spec.sections) {
    lines.push(`## ${section.title}`, "");
    for (const item of section.items) {
      const badge = item.source === "confirmed" ? "[Confirmed]" : "[AI Assumption]";
      lines.push(`- ${badge} ${item.text}`);
    }
    lines.push("");
  }
  return lines.join("\n").trim();
}
