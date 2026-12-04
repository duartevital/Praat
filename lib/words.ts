export type Token = { text: string; isWord: boolean };

export type Sentence = { text: string; tokens: Token[] };

const word = /[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu;

export function paragraphs(body: string) {
  return body
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

export function sentences(paragraph: string): Sentence[] {
  return paragraph
    .split(/(?<=[.!?…])\s+/)
    .filter(Boolean)
    .map((text) => ({ text, tokens: tokens(text) }));
}

function tokens(text: string): Token[] {
  const result: Token[] = [];
  let last = 0;
  for (const match of text.matchAll(word)) {
    if (match.index > last) result.push({ text: text.slice(last, match.index), isWord: false });
    result.push({ text: match[0], isWord: true });
    last = match.index + match[0].length;
  }
  if (last < text.length) result.push({ text: text.slice(last), isWord: false });
  return result;
}
