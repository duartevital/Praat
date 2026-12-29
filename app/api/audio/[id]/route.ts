import { readFile } from "node:fs/promises";
import { connection } from "next/server";
import { audioFile } from "@/lib/audio";

export async function GET(request: Request, { params }: RouteContext<"/api/audio/[id]">) {
  await connection();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) return new Response(null, { status: 404 });

  const line = new URL(request.url).searchParams.get("line");
  if (line !== null && !/^\d+$/.test(line)) return new Response(null, { status: 404 });

  const file = await readFile(audioFile(id, line === null ? undefined : Number(line))).catch(() => null);
  if (!file) return new Response(null, { status: 404 });

  const headers = { "Content-Type": "audio/wav", "Accept-Ranges": "bytes" };
  const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.get("range") ?? "");
  if (!range) return new Response(new Uint8Array(file), { headers });

  const start = Number(range[1]);
  const end = Math.min(range[2] ? Number(range[2]) : file.length - 1, file.length - 1);
  if (start > end) {
    return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${file.length}` } });
  }
  return new Response(new Uint8Array(file.subarray(start, end + 1)), {
    status: 206,
    headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${file.length}` },
  });
}
