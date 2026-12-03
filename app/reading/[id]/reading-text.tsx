"use client";

import { useRef, useState } from "react";
import type { Sense } from "@/lib/dictionary";
import { paragraphs, sentences } from "@/lib/words";
import { saveWord } from "../actions";

type Lookup = { source: "saved" | "dictionary"; senses: Sense[] };

type Explanation = { lemma: string; translation: string; note: string };

type Selected = {
  word: string;
  sentence: string;
  lookup?: Lookup;
  lookupError?: string;
  explanation?: Explanation;
  explaining?: boolean;
  explainError?: string;
};

export function ReadingText({ readingId, body, savedLemmas }: { readingId: number; body: string; savedLemmas: string[] }) {
  const [selected, setSelected] = useState<Selected | null>(null);
  const [saved, setSaved] = useState(() => new Set(savedLemmas.map(bareLemma)));
  const [saveError, setSaveError] = useState<string | null>(null);
  const lookups = useRef(new Map<string, Lookup>());

  function update(word: string, sentence: string, change: Partial<Selected>) {
    setSelected((s) => (s?.word === word && s.sentence === sentence ? { ...s, ...change } : s));
  }

  async function open(word: string, sentence: string) {
    setSaveError(null);
    const key = word.toLowerCase();
    const cached = lookups.current.get(key);
    setSelected({ word, sentence, lookup: cached });
    if (cached) return;

    const { data, error } = await post<Lookup>("/api/lookup", { word });
    if (data) lookups.current.set(key, data);
    update(word, sentence, data ? { lookup: data } : { lookupError: error });
  }

  async function explain(current: Selected) {
    update(current.word, current.sentence, { explaining: true, explainError: undefined });
    const { data, error } = await post<Explanation>("/api/explain", { word: current.word, sentence: current.sentence });
    update(current.word, current.sentence, { explaining: false, explanation: data, explainError: error });
  }

  async function save(lemma: string, translation: string, current: Selected) {
    setSaveError(null);
    const result = await saveWord({ lemma, translation, example: current.sentence, readingId });
    if (!result.ok) {
      setSaveError(result.error);
      return;
    }
    setSaved((s) => new Set(s).add(bareLemma(lemma)).add(current.word.toLowerCase()));
  }

  return (
    <>
      <article className="flex flex-col gap-4 text-lg leading-relaxed">
        {paragraphs(body).map((paragraph, i) => (
          <p key={i}>
            {sentences(paragraph).map((sentence, j) => (
              <span key={j}>
                {j > 0 && " "}
                {sentence.tokens.map((token, k) =>
                  token.isWord ? (
                    <button
                      key={k}
                      onClick={() => open(token.text, sentence.text)}
                      className={`rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 ${
                        saved.has(token.text.toLowerCase()) ? "underline decoration-dotted underline-offset-4" : ""
                      } ${selected?.word === token.text && selected.sentence === sentence.text ? "bg-yellow-100 dark:bg-yellow-900" : ""}`}
                    >
                      {token.text}
                    </button>
                  ) : (
                    <span key={k}>{token.text}</span>
                  ),
                )}
              </span>
            ))}
          </p>
        ))}
      </article>

      {selected && (
        <div className="sticky bottom-4 flex items-start justify-between gap-4 rounded-lg border border-zinc-300 bg-white px-4 py-3 shadow-lg dark:border-zinc-700 dark:bg-zinc-950">
          <div className="flex flex-col gap-2">
            <WordDetails selected={selected} saved={saved} onSave={(lemma, translation) => save(lemma, translation, selected)} />
            {saveError && <p className="text-sm text-red-700 dark:text-red-300">{saveError}</p>}
            {!selected.explanation && (
              <button
                onClick={() => explain(selected)}
                disabled={selected.explaining}
                className="self-start text-sm text-zinc-500 underline underline-offset-4 disabled:opacity-40"
              >
                {selected.explaining ? "Explaining…" : "Explain in this sentence"}
              </button>
            )}
            {selected.explainError && <p className="text-sm text-red-700 dark:text-red-300">{selected.explainError}</p>}
          </div>
          <button onClick={() => setSelected(null)} aria-label="Close" className="text-zinc-500">
            ✕
          </button>
        </div>
      )}
    </>
  );
}

function WordDetails({
  selected,
  saved,
  onSave,
}: {
  selected: Selected;
  saved: Set<string>;
  onSave: (lemma: string, translation: string) => void;
}) {
  if (selected.explanation) {
    const e = selected.explanation;
    return (
      <div className="flex flex-col gap-1">
        <Entry lemma={e.lemma} translation={e.translation} saved={saved} onSave={onSave} />
        <p className="text-sm text-zinc-600 dark:text-zinc-400">{e.note}</p>
      </div>
    );
  }
  if (selected.lookupError) return <p className="text-sm text-red-700 dark:text-red-300">{selected.lookupError}</p>;
  if (!selected.lookup) return <p className="text-zinc-500">Looking up “{selected.word}”…</p>;
  if (selected.lookup.senses.length === 0) return <p className="text-zinc-500">“{selected.word}” is not in the dictionary.</p>;

  return (
    <ul className="flex flex-col gap-1">
      {selected.lookup.senses.map((s, i) => (
        <li key={i}>
          <Entry lemma={s.lemma} partOfSpeech={s.partOfSpeech} translation={s.translation} saved={saved} onSave={onSave} />
        </li>
      ))}
    </ul>
  );
}

function Entry({
  lemma,
  partOfSpeech,
  translation,
  saved,
  onSave,
}: {
  lemma: string;
  partOfSpeech?: string;
  translation: string;
  saved: Set<string>;
  onSave: (lemma: string, translation: string) => void;
}) {
  return (
    <p>
      <span className="font-semibold">{lemma}</span>
      {partOfSpeech && <span className="text-sm text-zinc-500"> {partOfSpeech}</span>} — {translation}{" "}
      {saved.has(bareLemma(lemma)) ? (
        <span className="text-sm text-green-700 dark:text-green-400">saved</span>
      ) : (
        <button onClick={() => onSave(lemma, translation)} className="text-sm underline underline-offset-4">
          Save
        </button>
      )}
    </p>
  );
}

async function post<T>(url: string, body: unknown): Promise<{ data?: T; error?: string }> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }).catch(() => null);
  const json = await response?.json().catch(() => null);
  if (!response?.ok || !json) return { error: json?.error ?? "Request failed." };
  return { data: json };
}

function bareLemma(lemma: string) {
  return lemma.toLowerCase().replace(/^(de|het) /, "");
}
