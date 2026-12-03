"use client";

import { useRef, useState } from "react";
import { paragraphs, sentences } from "@/lib/words";
import { saveWord } from "../actions";

type Lookup = { lemma: string; translation: string; note: string };

type Selected = {
  word: string;
  sentence: string;
  state: "loading" | "error" | "ready" | "saving" | "saved";
  lookup?: Lookup;
  error?: string;
};

export function ReadingText({ readingId, body, savedLemmas }: { readingId: number; body: string; savedLemmas: string[] }) {
  const [selected, setSelected] = useState<Selected | null>(null);
  const [saved, setSaved] = useState(() => new Set(savedLemmas.map(bareLemma)));
  const cache = useRef(new Map<string, Lookup>());

  async function open(word: string, sentence: string) {
    const key = `${word.toLowerCase()}|${sentence}`;
    const cached = cache.current.get(key);
    if (cached) {
      setSelected({ word, sentence, state: "ready", lookup: cached });
      return;
    }
    setSelected({ word, sentence, state: "loading" });
    const response = await fetch("/api/lookup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ word, sentence }),
    }).catch(() => null);
    const data = await response?.json().catch(() => null);
    if (!response?.ok || !data) {
      const error = data?.error ?? "Lookup failed.";
      setSelected((s) => (s?.word === word && s.sentence === sentence ? { ...s, state: "error", error } : s));
      return;
    }
    cache.current.set(key, data);
    setSelected((s) => (s?.word === word && s.sentence === sentence ? { ...s, state: "ready", lookup: data } : s));
  }

  async function save(current: Selected & { lookup: Lookup }) {
    setSelected({ ...current, state: "saving" });
    const result = await saveWord({
      lemma: current.lookup.lemma,
      translation: current.lookup.translation,
      example: current.sentence,
      readingId,
    });
    if (!result.ok) {
      setSelected({ ...current, state: "error", error: result.error });
      return;
    }
    setSaved((s) => new Set(s).add(bareLemma(current.lookup.lemma)).add(current.word.toLowerCase()));
    setSelected({ ...current, state: "saved" });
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
          <WordDetails selected={selected} onSave={save} />
          <button onClick={() => setSelected(null)} aria-label="Close" className="text-zinc-500">
            ✕
          </button>
        </div>
      )}
    </>
  );
}

function WordDetails({ selected, onSave }: { selected: Selected; onSave: (s: Selected & { lookup: Lookup }) => void }) {
  if (selected.state === "loading") return <p className="text-zinc-500">Looking up “{selected.word}”…</p>;
  if (!selected.lookup) return <p className="text-sm text-red-700 dark:text-red-300">{selected.error}</p>;

  const lookup = selected.lookup;
  return (
    <div className="flex flex-col gap-1">
      <p>
        <span className="font-semibold">{lookup.lemma}</span> — {lookup.translation}
      </p>
      {lookup.note && <p className="text-sm text-zinc-600 dark:text-zinc-400">{lookup.note}</p>}
      {selected.state === "error" && <p className="text-sm text-red-700 dark:text-red-300">{selected.error}</p>}
      {selected.state === "saved" ? (
        <p className="text-sm text-green-700 dark:text-green-400">Saved to vocabulary</p>
      ) : (
        <button
          onClick={() => onSave({ ...selected, lookup })}
          disabled={selected.state === "saving"}
          className="self-start text-sm underline underline-offset-4 disabled:opacity-40"
        >
          {selected.state === "saving" ? "Saving…" : "Save"}
        </button>
      )}
    </div>
  );
}

function bareLemma(lemma: string) {
  return lemma.toLowerCase().replace(/^(de|het) /, "");
}
