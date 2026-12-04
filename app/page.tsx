import Link from "next/link";
import { scenarios } from "@/lib/prompts";
import { startConversation } from "./actions";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-6 py-24">
      <h1 className="text-4xl font-semibold tracking-tight">Praat</h1>
      <p className="text-lg text-zinc-600 dark:text-zinc-400">
        Learn Dutch by talking with an AI tutor. Pick a scenario to start a conversation.
      </p>
      <form action={startConversation} className="grid gap-3 sm:grid-cols-2">
        {scenarios.map((s) => (
          <button
            key={s.id}
            name="scenario"
            value={s.id}
            className="rounded-lg border border-zinc-300 px-4 py-3 text-left hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
          >
            {s.label}
          </button>
        ))}
      </form>
      <nav className="flex gap-4 text-sm underline underline-offset-4">
        <Link href="/reading">Reading</Link>
        <Link href="/vocabulary">Vocabulary</Link>
        <Link href="/conversations">Past conversations</Link>
        <Link href="/mistakes">My mistakes</Link>
        <Link href="/level">My level</Link>
        <a href="/api/test" className="text-zinc-500">
          Test the Gemini connection
        </a>
      </nav>
    </main>
  );
}
