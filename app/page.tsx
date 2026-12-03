export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 px-6 py-24">
      <h1 className="text-4xl font-semibold tracking-tight">Praat</h1>
      <p className="text-lg text-zinc-600 dark:text-zinc-400">
        Learn Dutch by reading, listening, speaking and talking with an AI tutor.
      </p>
      <a href="/api/test" className="text-sm underline underline-offset-4">
        Test the Gemini connection
      </a>
    </main>
  );
}
