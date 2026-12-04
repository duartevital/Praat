import { z } from "zod";

const API = "https://en.wiktionary.org/api/rest_v1/page/definition/";

const Section = z.object({
  partOfSpeech: z.string(),
  definitions: z.array(z.object({ definition: z.string() })),
});
type Section = z.infer<typeof Section>;

const Page = z.object({ nl: z.array(Section).optional() });

export type Sense = { lemma: string; partOfSpeech: string; translation: string };

export async function lookupWord(word: string): Promise<Sense[]> {
  let sections = await fetchDutch(word);
  if (sections.length === 0 && word !== word.toLowerCase()) {
    word = word.toLowerCase();
    sections = await fetchDutch(word);
  }

  const senses = directSenses(word, sections);
  const baseForms = [...new Set(sections.flatMap((s) => s.definitions.map((d) => formOf(d.definition))))]
    .filter((base): base is string => Boolean(base) && base !== word)
    .slice(0, 2);
  for (const base of baseForms) senses.push(...directSenses(base, await fetchDutch(base)));

  return senses.slice(0, 4);
}

async function fetchDutch(word: string): Promise<Section[]> {
  const response = await fetch(API + encodeURIComponent(word), {
    headers: { "User-Agent": "praat-local-dev" },
    signal: AbortSignal.timeout(5000),
  });
  if (response.status === 404) return [];
  if (!response.ok) throw new Error(`Wiktionary returned ${response.status}`);
  return Page.parse(await response.json()).nl ?? [];
}

function directSenses(lemma: string, sections: Section[]): Sense[] {
  return sections.flatMap((section) => {
    const meanings = section.definitions
      .filter((d) => !d.definition.includes("form-of-definition"))
      .map((d) => plainText(d.definition))
      .filter(Boolean)
      .slice(0, 3);
    if (meanings.length === 0) return [];
    return [{ lemma, partOfSpeech: section.partOfSpeech.toLowerCase(), translation: meanings.join("; ") }];
  });
}

function formOf(html: string) {
  return html.match(/form-of-definition-link[^]*?title="([^"]+)"/)?.[1];
}

function plainText(html: string) {
  return html
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .split("\n")[0]
    .trim();
}
