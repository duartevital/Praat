import { levels, type Level } from "@/lib/schema";
import { saveLevel } from "./actions";

export function LevelButtons({ current }: { current?: Level }) {
  async function pick(formData: FormData) {
    "use server";
    await saveLevel(String(formData.get("level")));
  }

  return (
    <form action={pick} className="flex gap-2">
      {levels.map((level) => (
        <button
          key={level}
          name="level"
          value={level}
          className={
            level === current
              ? "rounded-lg bg-accent px-4 py-2 text-white hover:bg-accent-strong"
              : "rounded-lg border border-line bg-surface px-4 py-2 hover:bg-accent-soft"
          }
        >
          {level}
        </button>
      ))}
    </form>
  );
}
