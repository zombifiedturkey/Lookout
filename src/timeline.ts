import { frigateJson, BadRequest } from "./frigate.js";

interface Segment {
  start_time: number;
  end_time: number;
}
interface RawEvent {
  id: string;
  label: string;
  start_time: number;
  end_time: number | null;
}

export interface Timeline {
  camera: string;
  from: number;
  to: number;
  // Stretches with continuous recording (gaps up to 10 s are joined).
  ranges: { start: number; end: number }[];
  events: { id: string; label: string; start: number; end: number | null }[];
}

const MAX_SPAN_S = 36 * 3600;
const JOIN_GAP_S = 10;

export function parseTimes(fromRaw: string | null, toRaw: string | null): { from: number; to: number } {
  const from = Math.floor(Number(fromRaw));
  const to = Math.floor(Number(toRaw));
  if (!Number.isFinite(from) || !Number.isFinite(to) || from <= 0 || to <= from) throw new BadRequest("Bad from/to");
  if (to - from > MAX_SPAN_S) throw new BadRequest("Time span too long");
  return { from, to };
}

// What was recorded, and what was detected, for one camera between two times (unix seconds).
export async function getTimeline(camera: string, from: number, to: number): Promise<Timeline> {
  const q = new URLSearchParams({ after: String(from), before: String(to) });
  const eq = new URLSearchParams({ camera, after: String(from), before: String(to), limit: "200", include_thumbnails: "0" });
  const [segs, evs] = await Promise.all([
    frigateJson<Segment[]>(`/api/${encodeURIComponent(camera)}/recordings?${q}`),
    frigateJson<RawEvent[]>(`/api/events?${eq}`),
  ]);
  const sorted = segs.filter((s) => s.end_time > s.start_time).sort((a, b) => a.start_time - b.start_time);
  const ranges: { start: number; end: number }[] = [];
  for (const s of sorted) {
    const last = ranges[ranges.length - 1];
    if (last && s.start_time - last.end <= JOIN_GAP_S) last.end = Math.max(last.end, s.end_time);
    else ranges.push({ start: Math.max(from, Math.floor(s.start_time)), end: Math.min(to, Math.ceil(s.end_time)) });
  }
  return {
    camera,
    from,
    to,
    ranges,
    events: evs.map((e) => ({ id: e.id, label: e.label, start: e.start_time, end: e.end_time })),
  };
}

const MAX_VOD_S = 15 * 60;

// Path of a video covering [start, end] on one camera. Rounded to 5 s so repeated requests share the in-memory cache.
export function vodPath(camera: string, startRaw: string | null, endRaw: string | null): string {
  const start = Math.floor(Number(startRaw) / 5) * 5;
  let end = Math.ceil(Number(endRaw) / 5) * 5;
  if (!Number.isFinite(start) || !Number.isFinite(end) || start <= 0 || end <= start) throw new BadRequest("Bad start/end");
  end = Math.min(end, start + MAX_VOD_S);
  return `/api/${encodeURIComponent(camera)}/start/${start}/end/${end}/clip.mp4`;
}
