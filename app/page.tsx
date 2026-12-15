import { scenarios } from "@/lib/prompts";
import { startConversation } from "./actions";

export default function Home() {
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Tutor</h1>
      <p className="text-muted">
        Learn Dutch by talking with an AI tutor. Pick a scenario to start a conversation.
      </p>
      <form action={startConversation} className="grid gap-3 sm:grid-cols-2">
        {scenarios.map((s) => (
          <button
            key={s.id}
            name="scenario"
            value={s.id}
            className="rounded-lg border border-line bg-surface px-4 py-3 text-left hover:bg-accent-soft"
          >
            {s.label}
          </button>
        ))}
      </form>
    </>
  );
}
