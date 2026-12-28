import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyEvent } from "react";
import { fetchSaved, eventThumbUrl, eventClipUrl, savedClipUrl, savedThumbUrl, type EventItem, type SavedClip } from "../api";
import { labelGroup } from "../lib/format";
import { clockOf } from "./bits";

export interface Playing { title: string; sub: string; url: string }

function Tile({ thumb, a, b, tone, onPlay, w }: { thumb: string; a: string; b: string; tone: string; onPlay: () => void; w?: number }) {
  return (
    <button type="button" data-f onClick={onPlay} onFocus={(e) => e.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" })}
      className="tv-pic" style={{ flex: w ? `1 0 ${w}px` : 1, background: "#1d1b19", textAlign: "left" }}>
      <img alt="" src={thumb} />
      <div className="tv-chip" style={{ background: tone, fontSize: 24 }}>{a} · {b}</div>
    </button>
  );
}

const ROWS: { key: "person" | "car" | "animal"; name: string; bg: string }[] = [
  { key: "person", name: "People", bg: "#d9512c" }, { key: "car", name: "Cars", bg: "#23586e" }, { key: "animal", name: "Animals", bg: "#1f7f86" },
];

export function Events({ events, onPlay }: { events: EventItem[]; onPlay: (p: Playing) => void }) {
  const rows = ROWS.map((r) => ({ ...r, items: events.filter((e) => labelGroup(e.label) === r.key && e.hasClip) }));
  return (
    <div className="tv-col" style={{ flex: 1 }}>
      {rows.map((r) => (
        <div key={r.key} className="tv-row" style={{ flex: 1 }}>
          <div style={{ width: 360, flex: "none", background: r.bg, padding: "0 32px", display: "flex", flexDirection: "column", justifyContent: "center" }}>
            <span style={{ fontWeight: 800, fontSize: 84, lineHeight: 1 }}>{r.name}</span>
            <span style={{ fontWeight: 500, fontSize: 34 }}>{r.items.length} clips</span>
          </div>
          <div className="tv-row tv-scroll" style={{ flex: 1 }}>
            {r.items.length === 0 && <div className="tv-msg" style={{ fontSize: 40, color: "#bdb6a6" }}>Nothing yet</div>}
            {r.items.map((e, i) => (
              <Tile key={e.id} w={292} thumb={eventThumbUrl(e.id)} a={e.cameraLabel} b={`${new Date(e.startTime * 1000).toLocaleDateString("en-AU", { weekday: "short" })} ${clockOf(e.startTime)}`} tone={i % 2 ? "#1f7f86" : "#23586e"}
                onPlay={() => onPlay({ title: `${r.name.replace(/s$/, "")} · ${e.cameraLabel}`, sub: clockOf(e.startTime), url: eventClipUrl(e.id) })} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function Saved({ onPlay }: { onPlay: (p: Playing) => void }) {
  const [items, setItems] = useState<SavedClip[] | null>(null);
  useEffect(() => { fetchSaved().then(setItems).catch(() => setItems([])); }, []);
  if (!items) return <div className="tv-msg">Loading…</div>;
  if (items.length === 0) return <div className="tv-msg" style={{ color: "#bdb6a6" }}>No saved clips yet. Save them from the Lookout web page.</div>;
  const rows: SavedClip[][] = [];
  for (let i = 0; i < items.length; i += 4) rows.push(items.slice(i, i + 4));
  return (
    <div className="tv-col tv-scroll" style={{ flex: 1 }}>
      {rows.map((r, ri) => (
        <div key={ri} className="tv-row" style={{ height: 316, flex: "none" }}>
          {r.map((c, i) => (
            <Tile key={c.id} thumb={savedThumbUrl(c.id)} a={c.name || c.cameraLabel} b={clockOf(c.recordedAt)} tone={i % 2 ? "#1f7f86" : "#23586e"} onPlay={() => onPlay({ title: c.name || c.cameraLabel, sub: c.cameraLabel, url: savedClipUrl(c.id) })} />
          ))}
          {Array.from({ length: 4 - r.length }).map((_, k) => <div key={k} style={{ flex: 1 }} />)}
        </div>
      ))}
    </div>
  );
}

// Full-screen clip. OK = pause, left/right = 10 s, BACK = close.
export function ClipModal({ p, onClose }: { p: Playing; onClose: () => void }) {
  const v = useRef<HTMLVideoElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  useEffect(() => { box.current?.focus(); }, []);
  const key = (e: ReactKeyEvent) => {
    const el = v.current; if (!el) return;
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (el.paused) void el.play(); else el.pause(); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); el.currentTime = Math.max(0, el.currentTime - 10); }
    else if (e.key === "ArrowRight") { e.preventDefault(); el.currentTime = Math.min(el.duration || 1e9, el.currentTime + 10); }
    else if (e.key === "ArrowUp" || e.key === "ArrowDown") e.preventDefault();
  };
  return (
    <div className="tv-modal" ref={box} tabIndex={0} onKeyDown={key} style={{ outline: 0 }}>
      <div className="tv-row" style={{ height: 88, flex: "none" }}>
        <div className="tv-head" style={{ flex: 1, fontSize: 52 }}>{p.title}</div>
        <div style={{ width: 360, background: "#e8dcc3", color: "#1b1a16", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 48 }}>{p.sub}</div>
      </div>
      <div className="tv-pic" style={{ flex: 1 }}>
        <video ref={v} src={p.url} autoPlay playsInline onEnded={onClose} onPause={() => setPaused(true)} onPlay={() => setPaused(false)} />
        {paused && <div style={{ position: "absolute", left: 0, bottom: 0, background: "#d9512c", padding: "8px 24px", fontWeight: 800, fontSize: 36 }}>Paused</div>}
      </div>
      <div style={{ height: 64, flex: "none", background: "#2b2a27", display: "flex", alignItems: "center", padding: "0 28px", fontWeight: 700, fontSize: 30, color: "#bdb6a6" }}>OK pause · ◀ ▶ 10 s · Back close</div>
    </div>
  );
}
