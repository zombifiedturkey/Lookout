import { useEffect, useState } from "react";
import { authFetchJson, type Camera, type EventItem } from "../api";
import { Icon, LivePic, clockOf } from "./bits";

interface Timeline { from: number; to: number; ranges: { start: number; end: number }[]; events: { id: string; label: string; start: number; end: number | null }[] }

export function useTimeline(camera: string, from: number, to: number, refreshMs = 0): Timeline | null {
  const [tl, setTl] = useState<Timeline | null>(null);
  useEffect(() => {
    let stop = false;
    setTl(null);
    const load = () => authFetchJson<Timeline>(`/api/cameras/${encodeURIComponent(camera)}/timeline?from=${from}&to=${to}`).then((t) => { if (!stop) setTl(t); }).catch(() => undefined);
    load();
    const t = refreshMs ? window.setInterval(load, refreshMs) : 0;
    return () => { stop = true; if (t) window.clearInterval(t); };
  }, [camera, from, to, refreshMs]);
  return tl;
}

export default function Live({ cameras, index, events, onIndex, onPlayback }: {
  cameras: Camera[]; index: number; events: EventItem[]; onIndex: (i: number) => void; onPlayback: (i: number, t: number) => void;
}) {
  const [quality, setQuality] = useState<"main" | "sub">("main");
  const cam = cameras[index];
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));
  useEffect(() => { const t = window.setInterval(() => setNow(Math.floor(Date.now() / 1000)), 60_000); return () => window.clearInterval(t); }, []);
  const from = now - 6 * 3600;
  const tl = useTimeline(cam?.name ?? "", Math.floor(from / 60) * 60, Math.floor(now / 60) * 60 + 60);
  if (!cam) return <div className="tv-msg">No cameras</div>;
  const mine = events.filter((e) => e.camera === cam.name).slice(0, 3);
  const pct = (t: number) => `${Math.max(0, Math.min(100, ((t - from) / (now - from)) * 100))}%`;
  const n = cameras.length;

  return (
    <div className="tv-row" style={{ flex: 1 }}>
      <div className="tv-col" style={{ flex: 3 }}>
        <div className="tv-pic" style={{ flex: 1 }}>
          <LivePic camera={cam} quality={quality} />
          <div style={{ position: "absolute", left: 0, top: 0, background: "#d9512c", padding: "8px 24px", fontWeight: 800, fontSize: 36 }}>Live</div>
        </div>
        <div className="tv-label"><div><b>{cam.label}</b><span>{quality === "main" ? "Main stream" : "Sub stream"}</span></div><div className="tv-live">Live</div></div>
        <div className="tv-row" style={{ height: 96, flex: "none" }}>
          <button type="button" data-f className="tv-btn" onClick={() => onIndex((index + n - 1) % n)}><Icon n="left" size={28} /> Prev</button>
          <button type="button" data-f className="tv-btn" onClick={() => onIndex((index + 1) % n)}>Next <Icon n="right" size={28} /></button>
          <button type="button" data-f className="tv-btn" onClick={() => setQuality(quality === "main" ? "sub" : "main")}>Stream: {quality}</button>
          <button type="button" data-f className="tv-btn" style={{ background: "#d9512c" }} onClick={() => onPlayback(index, now - 120)}>Playback here <Icon n="play" size={28} /></button>
        </div>
        <div style={{ height: 96, flex: "none", background: "#23586e", position: "relative" }}>
          <div style={{ position: "absolute", left: 24, right: 24, top: 0, bottom: 0 }}>
            <div style={{ position: "absolute", left: 0, right: 0, top: 52, height: 20, background: "#1d1b19" }}>
              {tl?.ranges.map((r, i) => <div key={i} style={{ position: "absolute", top: 0, bottom: 0, left: pct(r.start), width: `calc(${pct(r.end)} - ${pct(r.start)})`, background: "#1f7f86" }} />)}
            </div>
            {tl?.events.map((e) => <div key={e.id} style={{ position: "absolute", left: pct(e.start), top: 18, width: 6, height: 34, background: "#d9512c" }} />)}
            <div style={{ position: "absolute", right: 0, top: 0, bottom: 0, width: 6, background: "#fff3e6" }} />
            <span style={{ position: "absolute", left: 0, bottom: 0, fontWeight: 700, fontSize: 24, color: "#cfe3e8" }}>{clockOf(from)}</span>
            <span style={{ position: "absolute", right: 14, bottom: 0, fontWeight: 700, fontSize: 24, color: "#cfe3e8" }}>{clockOf(now)} now</span>
          </div>
        </div>
      </div>
      <div className="tv-col" style={{ flex: 1 }}>
        <div className="tv-col" style={{ height: 504, flex: "none" }}>
          {cameras.slice(0, 4).map((c, i) => (
            <button key={c.name} type="button" data-f className={i === index ? "tv-sel" : ""} style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 28px", fontWeight: 800, fontSize: 52 }} onClick={() => onIndex(i)}>
              <span>{c.label}</span><span style={{ fontWeight: 700, fontSize: 24, opacity: 0.7 }}>{i === index ? "Watching" : "Live"}</span>
            </button>
          ))}
        </div>
        <div className="tv-head" style={{ height: 64 }}>Recent here</div>
        {mine.length === 0 && <div style={{ flex: 1, background: "#2b2a27", display: "flex", alignItems: "center", padding: "0 28px", fontWeight: 700, fontSize: 34, color: "#bdb6a6" }}>Nothing detected lately</div>}
        {mine.map((e, i) => (
          <button key={e.id} type="button" data-f className={`tv-evrow${i % 2 ? " alt" : ""}`} onClick={() => onPlayback(index, e.startTime - 5)} style={{ background: "none" }}>
            <div className="th"><img alt="" src={`/api/events/${encodeURIComponent(e.id)}/thumbnail.jpg`} /></div>
            <div className="tx"><b>{e.label}</b><span>{clockOf(e.startTime)}</span></div>
          </button>
        ))}
      </div>
    </div>
  );
}
