"use client";

import { useEffect, useRef, useState } from "react";
import type { DialogueLine } from "@/lib/ai";
import type { DictationResult, DictationWord } from "@/lib/dictation";
import { checkDictation, makeLineAudio } from "../actions";
import { SpeedButtons, speakWithBrowserVoice, useHasDutchVoice } from "./player";

export type DictationItem = { index: number; line: DialogueLine; hasAudio: boolean; typed?: string; result?: DictationResult };

const smallButton = "rounded-lg border border-line px-3 py-1 hover:bg-accent-soft disabled:opacity-40";

export function Dictation({ listeningId, items, checked }: { listeningId: number; items: DictationItem[]; checked: boolean }) {
  const [answers, setAnswers] = useState(() => items.map(() => ""));
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const started = answers.some((answer) => answer.trim());

  async function submit() {
    setError(null);
    setChecking(true);
    const result = await checkDictation(listeningId, answers);
    if (!result.ok) setError(result.error);
    setChecking(false);
  }

  if (checked) {
    const right = items.reduce((sum, item) => sum + (item.result?.right ?? 0), 0);
    const total = items.reduce((sum, item) => sum + (item.result?.total ?? 0), 0);
    return (
      <div className="flex flex-col gap-4">
        <ol className="flex flex-col gap-5">
          {items.map((item, i) => (
            <li key={item.index} className="flex flex-col gap-2">
              <LinePlayer listeningId={listeningId} item={item} label={`Line ${i + 1}`} />
              {item.result && <Marked result={item.result} />}
              <p className="text-sm text-muted">
                You typed: <span lang="nl">{item.typed || "(nothing)"}</span>
              </p>
            </li>
          ))}
        </ol>
        <p className="font-semibold">
          {right}/{total} words right
        </p>
        <p className="text-sm text-muted">
          Wrong words show what you typed, crossed out, then the right word. Underlined words were missing; crossed-out grey words
          were extra.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
      className="flex flex-col gap-5"
    >
      <p className="text-sm text-muted">
        Play each line and type what you hear. A line&apos;s audio is made the first time you play it. You get one attempt.
      </p>
      {items.map((item, i) => (
        <div key={item.index} className="flex flex-col gap-2">
          <LinePlayer listeningId={listeningId} item={item} label={`Line ${i + 1}`} />
          <input
            name={`line-${i + 1}`}
            lang="nl"
            value={answers[i]}
            onChange={(e) => setAnswers((a) => a.map((x, j) => (j === i ? e.target.value : x)))}
            maxLength={500}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            disabled={checking}
            aria-label={`What you hear in line ${i + 1}`}
            placeholder="Typ wat je hoort…"
            className="rounded-lg border border-line bg-surface px-3 py-2"
          />
        </div>
      ))}
      {error && (
        <p role="alert" className="rounded-lg border border-correction-line bg-correction-soft px-4 py-2 text-sm text-correction">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={checking || !started}
        className="self-start rounded-lg bg-accent px-4 py-2 text-white hover:bg-accent-strong disabled:opacity-40"
      >
        {checking ? "Checking…" : "Check dictation"}
      </button>
      {!started && <p className="text-sm text-muted">Type at least one line to check.</p>}
    </form>
  );
}

function LinePlayer({ listeningId, item, label }: { listeningId: number; item: DictationItem; label: string }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [ready, setReady] = useState(item.hasAudio);
  const [loading, setLoading] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [browserVoice, setBrowserVoice] = useState(false);
  const hasDutchVoice = useHasDutchVoice();

  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  async function toggle() {
    if (browserVoice) {
      if (playing) speechSynthesis.cancel();
      else speakWithBrowserVoice([item.line], speed, () => setPlaying(false));
      setPlaying(!playing);
      return;
    }
    const element = audio.current;
    if (!element) return;
    if (!element.paused) {
      element.pause();
      return;
    }
    if (!ready) {
      setError(null);
      setLoading(true);
      const result = await makeLineAudio(listeningId, item.index);
      setLoading(false);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setReady(true);
    }
    if (!element.getAttribute("src")) element.src = `/api/audio/${listeningId}?line=${item.index}`;
    element.currentTime = 0;
    element.play().catch(() => setPlaying(false));
  }

  function changeSpeed(next: number) {
    setSpeed(next);
    if (audio.current) audio.current.playbackRate = next;
  }

  return (
    <div className="flex flex-col gap-2">
      <audio
        ref={audio}
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onLoadedMetadata={(e) => (e.currentTarget.playbackRate = speed)}
      />
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span className="font-semibold">{label}</span>
        <button type="button" onClick={toggle} disabled={loading} className={`${smallButton} min-w-16`}>
          {loading ? "Making…" : playing ? "Stop" : "Play"}
        </button>
        <SpeedButtons speed={speed} onChange={changeSpeed} />
      </div>
      {error && !browserVoice && (
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <p role="alert" className="text-correction">
            {error}
          </p>
          {hasDutchVoice && (
            <button type="button" onClick={() => setBrowserVoice(true)} className={smallButton}>
              Use the browser voice
            </button>
          )}
        </div>
      )}
    </div>
  );
}

const wordStyle: Record<DictationWord["status"], string> = {
  right: "text-accent",
  wrong: "font-semibold text-correction",
  missing: "font-semibold text-correction underline decoration-2 underline-offset-4",
  extra: "text-muted line-through",
};

function Marked({ result }: { result: DictationResult }) {
  return (
    <p lang="nl" className="rounded-lg border border-line bg-surface px-3 py-2 text-lg">
      {result.words.map((word, i) => (
        <span key={i}>
          {i > 0 && " "}
          {word.status === "wrong" && (
            <>
              <s className="text-muted">{word.typed}</s>{" "}
            </>
          )}
          <span className={wordStyle[word.status]}>
            {word.text}
            <span className="sr-only"> ({word.status})</span>
          </span>
        </span>
      ))}{" "}
      <span className="text-sm whitespace-nowrap text-muted">
        {result.right}/{result.total}
      </span>
    </p>
  );
}
