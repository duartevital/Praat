import type { DialogueLine } from "./ai";

export function linesToBody(lines: DialogueLine[]) {
  return lines.map((line) => `${oneLine(line.speaker).replaceAll(":", "")}: ${oneLine(line.text)}`).join("\n\n");
}

export function bodyToLines(body: string): DialogueLine[] {
  return body
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .map((paragraph) => {
      const colon = paragraph.indexOf(": ");
      if (colon === -1) return { speaker: "", text: paragraph };
      return { speaker: paragraph.slice(0, colon), text: paragraph.slice(colon + 2) };
    });
}

export function hasForeignScript(text: string) {
  return /(?!\p{Script=Latin})\p{L}|(?![0-9])\p{Nd}/u.test(text);
}

function oneLine(text: string) {
  return text.replace(/\s+/g, " ").trim();
}
