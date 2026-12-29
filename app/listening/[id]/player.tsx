"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { DialogueLine } from "@/lib/ai";
import { makeAudio } from "../actions";

const speeds = [0.6, 0.8, 1];

const panel = "flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5";
const primary = "rounded-lg bg-accent px-4 py-2 text-white hover:bg-accent-strong disabled:opacity-40";
const secondary = "rounded-lg border border-line px-4 py-2 hover:bg-accent-soft disabled:opacity-40";

export function Player({ listeningId, hasAudio, lines }: { listeningId: number; hasAudio: boolean; lines: DialogueLine[] }) {
  if (hasAudio) return <AudioPlayer src={`/api/audio/${listeningId}`} />;
  return <MakeAudio listeningId={listeningId} lines={lines} />;
}

function AudioPlayer({ src }: { src: string }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (audio.current) audio.current.src = src;
  }, [src]);

  function toggle() {
    const element = audio.current;
    if (!element) return;
    if (element.paused) void element.play();
    else element.pause();
  }

  function seek(to: number) {
    if (!audio.current) return;
    audio.current.currentTime = Math.max(0, to);
    setTime(audio.current.currentTime);
  }

  function changeSpeed(next: number) {
    setSpeed(next);
    if (audio.current) audio.current.playbackRate = next;
  }

  return (
    <section aria-label="Audio" className={panel}>
      <audio
        ref={audio}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onDurationChange={(e) => setDuration(e.currentTarget.duration)}
        onLoadedMetadata={(e) => (e.currentTarget.playbackRate = speed)}
        onError={() => setFailed(true)}
      />
      {failed && (
        <p role="alert" className="text-sm text-correction">
          The audio file could not be loaded. Reload the page to try again.
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={toggle} className={`${primary} min-w-20`}>
          {playing ? "Pause" : "Play"}
        </button>
        <button type="button" onClick={() => seek(time - 5)} className={secondary}>
          Back 5&nbsp;s
        </button>
        <span className="text-sm text-muted tabular-nums">
          {clock(time)} / {clock(duration)}
        </span>
      </div>
      <input
        type="range"
        aria-label="Position"
        aria-valuetext={`${clock(time)} of ${clock(duration)}`}
        min={0}
        max={duration || 1}
        step={0.1}
        value={time}
        onChange={(e) => seek(Number(e.target.value))}
        className="w-full accent-accent"
      />
      <SpeedButtons speed={speed} onChange={changeSpeed} />
    </section>
  );
}

function MakeAudio({ listeningId, lines }: { listeningId: number; lines: DialogueLine[] }) {
  const [making, setMaking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [browserVoice, setBrowserVoice] = useState(false);
  const hasDutchVoice = useHasDutchVoice();

  async function make() {
    setError(null);
    setMaking(true);
    const result = await makeAudio(listeningId);
    if (!result.ok) setError(result.error);
    setMaking(false);
  }

  if (browserVoice) return <BrowserVoicePlayer lines={lines} />;

  return (
    <section aria-label="Audio" className={panel}>
      {error && (
        <p role="alert" className="rounded-lg border border-correction-line bg-correction-soft px-4 py-2 text-sm text-correction">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={make} disabled={making} className={primary}>
          {making ? "Making audio…" : error ? "Try again" : "Make audio"}
        </button>
        {error && hasDutchVoice && (
          <button type="button" onClick={() => setBrowserVoice(true)} className={secondary}>
            Use the browser voice
          </button>
        )}
      </div>
      <p className="text-sm text-muted">
        {making ? "This takes about ten seconds." : "The audio is made once and kept, so replaying it is free."}
      </p>
    </section>
  );
}

function BrowserVoicePlayer({ lines }: { lines: DialogueLine[] }) {
  const [speaking, setSpeaking] = useState(false);
  const [speed, setSpeed] = useState(1);

  useEffect(() => () => speechSynthesis.cancel(), []);

  function toggle() {
    if (speaking) {
      speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    speakWithBrowserVoice(lines, speed, () => setSpeaking(false));
    setSpeaking(true);
  }

  return (
    <section aria-label="Audio" className={panel}>
      <p className="text-sm text-muted">Playing with the browser voice. Changing the speed applies from the next play.</p>
      <button type="button" onClick={toggle} className={`${primary} min-w-20 self-start`}>
        {speaking ? "Stop" : "Play"}
      </button>
      <SpeedButtons speed={speed} onChange={setSpeed} />
    </section>
  );
}

export function SpeedButtons({ speed, onChange }: { speed: number; onChange: (speed: number) => void }) {
  return (
    <div role="group" aria-label="Speed" className="flex flex-wrap items-center gap-2 text-sm">
      <span className="text-muted">Speed</span>
      {speeds.map((s) => (
        <button
          key={s}
          type="button"
          aria-pressed={speed === s}
          onClick={() => onChange(s)}
          className={`rounded-lg border px-3 py-1 ${
            speed === s ? "border-accent bg-accent-soft text-accent-strong" : "border-line hover:bg-accent-soft"
          }`}
        >
          {s}×
        </button>
      ))}
    </div>
  );
}

export function speakWithBrowserVoice(lines: DialogueLine[], rate: number, onEnd: () => void) {
  const voice = dutchVoice();
  const speakers = [...new Set(lines.map((line) => line.speaker))];
  speechSynthesis.cancel();
  lines.forEach((line, i) => {
    const utterance = new SpeechSynthesisUtterance(line.text);
    utterance.lang = "nl-NL";
    if (voice) utterance.voice = voice;
    utterance.rate = rate;
    if (speakers.length > 1) utterance.pitch = speakers.indexOf(line.speaker) === 0 ? 1.2 : 0.8;
    if (i === lines.length - 1) {
      utterance.onend = onEnd;
      utterance.onerror = onEnd;
    }
    speechSynthesis.speak(utterance);
  });
}

function dutchVoice() {
  const voices = speechSynthesis.getVoices().filter((voice) => voice.lang.startsWith("nl"));
  return voices.find((voice) => voice.lang.replace("_", "-") === "nl-NL") ?? voices[0];
}

export function useHasDutchVoice() {
  return useSyncExternalStore(
    (onChange) => {
      if (!("speechSynthesis" in window)) return () => {};
      speechSynthesis.addEventListener("voiceschanged", onChange);
      return () => speechSynthesis.removeEventListener("voiceschanged", onChange);
    },
    () => "speechSynthesis" in window && dutchVoice() !== undefined,
    () => false,
  );
}

function clock(seconds: number) {
  if (!Number.isFinite(seconds)) return "0:00";
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}
