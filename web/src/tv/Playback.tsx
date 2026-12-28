import { useCallback, useEffect, useRef, useState, type KeyboardEvent as ReactKeyEvent } from "react";
import { withToken, type Camera } from "../api";
import { Icon, clockOf, startOfDay } from "./bits";
import { useTimeline } from "./Live";

const CHUNK = 300; // seconds of video fetched at a time

export default function Playback({ cameras, index, startAt, onIndex }: { cameras: Camera[]; index: number; startAt: number | null; onIndex: (i: number) => void }) {
  const cam = cameras[index];
  const nowS = Math.floor(Date.now() / 1000);
  const [t, setT] = useState(() => startAt ?? nowS - 600); // playhead, unix seconds
  const [day, setDay] = useState(() => startOfDay(startAt ?? nowS));
  const [chunk, setChunk] = useState({ start: Math.floor((startAt ?? nowS - 600) / 5) * 5, offset: 0 });
  const [playing, setPlaying] = useState(true);
  const [rate, setRate] = useState(1);
  const [loading, setLoading] = useState(true);
  const video = useRef<HTMLVideoElement>(null);
  const pending = useRef<number | undefined>(undefined);
  const dayEnd = Math.min(day + 86400, nowS);
  const tl = useTimeline(cam?.name ?? "", day, Math.max(day + 60, dayEnd), 60_000);

  const seek = useCallback((to: number) => {
    const clamped = Math.max(day, Math.min(to, Math.floor(Date.now() / 1000) - 20));
    const start = Math.floor(clamped / 5) * 5;
    setT(clamped);
    setLoading(true);
    setChunk({ start, offset: clamped - start });
  }, [day]);

  // moving to a different day or camera restarts at the first recording of that day
  useEffect(() => { setDay(startOfDay(startAt ?? Math.floor(Date.now() / 1000))); }, [startAt]);

  useEffect(() => { const v = video.current; if (v) v.playbackRate = rate; }, [rate, chunk]);
  useEffect(() => { const v = video.current; if (!v) return; if (playing) v.play().catch(() => undefined); else v.pause(); }, [playing, chunk]);

  const src = cam ? withToken(`/api/cameras/${encodeURIComponent(cam.name)}/vod.mp4?start=${chunk.start}&end=${chunk.start + CHUNK}`) : "";
  const events = tl?.events.slice().sort((a, b) => b.start - a.start) ?? [];
  const sortedAsc = events.slice().reverse();
  const prevEv = [...sortedAsc].reverse().find((e) => e.start < t - 8);
  const nextEv = sortedAsc.find((e) => e.start > t + 2);
  const span = Math.max(1, dayEnd - day);
  const pc = (x: number) => `${Math.max(0, Math.min(100, ((x - day) / span) * 100))}%`;
  const dayLabel = new Date(day * 1000).toLocaleDateString("en-AU", { weekday: "short", day: "numeric", month: "short" });
  const isToday = day === startOfDay(nowS);

  const onVideoEnd = () => {
    const nextT = chunk.start + CHUNK;
    const gap = tl?.ranges.find((r) => r.start > chunk.start + CHUNK - 1);
    const covered = tl?.ranges.some((r) => r.start <= nextT && r.end > nextT);
    if (nextT < nowS - 20) seek(covered || !gap ? nextT : gap.start);
  };

  if (!cam) return <div className="tv-msg">No cameras</div>;
  const tick = (e: ReactKeyEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const step = (e.repeat ? 300 : 60) * (e.key === "ArrowLeft" ? -1 : 1);
    const nt = Math.max(day, Math.min(t + step, dayEnd));
    setT(nt);
    window.clearTimeout(pending.current);
    pending.current = window.setTimeout(() => seek(nt), 700);
  };

  return (
    <div className="tv-row" style={{ flex: 1 }}>
      <div className="tv-col" style={{ flex: 3 }}>
        <div className="tv-pic" style={{ flex: 1 }}>
          <video
            key={src}
            ref={video}
            src={src}
            autoPlay
            playsInline
            onLoadedMetadata={(e) => { e.currentTarget.currentTime = Math.min(chunk.offset, Math.max(0, e.currentTarget.duration - 0.5)); setLoading(false); }}
            onTimeUpdate={(e) => { if (!loading) setT(chunk.start + e.currentTarget.currentTime); }}
            onEnded={onVideoEnd}
            onError={() => setLoading(false)}
          />
          <div style={{ position: "absolute", left: 0, top: 0, background: "#e8dcc3", color: "#1b1a16", padding: "8px 24px", fontWeight: 800, fontSize: 36 }}>Recording · {clockOf(t)}</div>
          {loading && <div style={{ position: "absolute", right: 0, top: 0, background: "#d9512c", padding: "8px 24px", fontWeight: 800, fontSize: 36 }}>Loading…</div>}
        </div>
        <div className="tv-row" style={{ height: 96, flex: "none" }}>
          <button type="button" data-f className="tv-btn" style={{ flex: "0 0 240px" }} disabled={!prevEv} onClick={() => prevEv && seek(prevEv.start - 5)}><Icon n="prev" size={30} /> Event</button>
          <button type="button" data-f className="tv-btn" style={{ flex: "0 0 170px" }} onClick={() => seek(t - 10)}><Icon n="back10" size={30} /> 10s</button>
          <button type="button" data-f className="tv-btn" aria-label={playing ? "Pause" : "Play"} style={{ flex: "0 0 200px", background: "#d9512c" }} onClick={() => setPlaying(!playing)}><Icon n={playing ? "pause" : "play"} /></button>
          <button type="button" data-f className="tv-btn" style={{ flex: "0 0 170px" }} onClick={() => seek(t + 10)}>10s <Icon n="fwd10" size={30} /></button>
          <button type="button" data-f className="tv-btn" style={{ flex: "0 0 240px" }} disabled={!nextEv} onClick={() => nextEv && seek(nextEv.start - 5)}>Event <Icon n="next" size={30} /></button>
          {[1, 2, 4].map((r) => <button key={r} type="button" data-f className={`tv-btn${rate === r ? " tv-sel" : ""}`} onClick={() => setRate(r)}>{r}×</button>)}
        </div>
        <div data-f tabIndex={0} onKeyDown={tick} aria-label="Timeline" style={{ height: 176, flex: "none", background: "#23586e", position: "relative" }}>
          <div style={{ position: "absolute", left: 32, right: 32, top: 0, bottom: 0 }}>
            <div style={{ position: "absolute", left: 0, right: 0, top: 56, height: 52, background: "#1d1b19" }}>
              {tl?.ranges.map((r, i) => <div key={i} style={{ position: "absolute", top: 0, bottom: 0, left: pc(r.start), width: `calc(${pc(r.end)} - ${pc(r.start)})`, background: "#1f7f86" }} />)}
              {tl?.events.map((e) => <div key={e.id} style={{ position: "absolute", left: pc(e.start), top: -26, width: 6, height: 26, background: "#d9512c" }} />)}
            </div>
            {[0, 3, 6, 9, 12, 15, 18, 21, 24].map((h) => <div key={h} style={{ position: "absolute", left: `${(h / 24) * 100}%`, bottom: 4, transform: "translateX(-50%)", fontWeight: 700, fontSize: 24, color: "#cfe3e8" }}>{String(h).padStart(2, "0")}</div>)}
            <div style={{ position: "absolute", left: pc(t), top: 40, bottom: 34, width: 6, background: "#fff3e6" }} />
            <div style={{ position: "absolute", left: pc(t), top: 0, transform: "translateX(-50%)", background: "#fff3e6", color: "#1b0d08", fontWeight: 800, fontSize: 28, padding: "0 12px", lineHeight: "36px" }}>{clockOf(t)}</div>
          </div>
        </div>
      </div>
      <div className="tv-col" style={{ flex: 1 }}>
        <div className="tv-row" style={{ height: 96, flex: "none" }}>
          <button type="button" data-f aria-label="Previous day" style={{ width: 96 }} onClick={() => { setDay(day - 86400); setT(day - 86400 + 12 * 3600); seek(day - 86400 + 12 * 3600); }}><Icon n="left" size={40} /></button>
          <div style={{ flex: 1, background: "#e8dcc3", color: "#1b1a16", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 48 }}>{isToday ? "Today" : dayLabel}</div>
          <button type="button" data-f aria-label="Next day" style={{ width: 96 }} disabled={isToday} onClick={() => { const d = day + 86400; setDay(d); const to = d === startOfDay(nowS) ? nowS - 600 : d + 12 * 3600; seek(to); }}><Icon n="right" size={40} /></button>
        </div>
        <div className="tv-col" style={{ height: 304, flex: "none" }}>
          {cameras.slice(0, 4).map((c, i) => (
            <button key={c.name} type="button" data-f className={i === index ? "tv-sel" : ""} style={{ flex: 1, textAlign: "left", padding: "0 28px", fontWeight: 800, fontSize: 40 }} onClick={() => onIndex(i)}>{c.label}</button>
          ))}
        </div>
        <div className="tv-head" style={{ height: 64 }}>Events · {events.length}</div>
        {events.slice(0, 4).map((e, i) => {
          const on = t >= e.start - 5 && t <= (e.end ?? e.start) + 10;
          return (
            <button key={e.id} type="button" data-f className={`tv-evrow${i % 2 ? " alt" : ""}`} style={{ background: "none" }} onClick={() => seek(e.start - 5)}>
              <div className="th"><img alt="" src={withToken(`/api/events/${encodeURIComponent(e.id)}/thumbnail.jpg`)} /></div>
              <div className={`tx${on ? " tv-sel" : ""}`}><b>{e.label}</b><span>{clockOf(e.start)}</span></div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
