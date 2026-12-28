import { useEffect, useRef, useState } from "react";
import { fetchEvents, type Camera, type EventItem } from "../api";
import { labelGroup } from "../lib/format";
import { LivePic, SnapImg, clockOf, startOfDay } from "./bits";

export function useTodayEvents(): EventItem[] {
  const [ev, setEv] = useState<EventItem[]>([]);
  useEffect(() => {
    let stop = false;
    const load = () => fetchEvents().then((e) => { if (!stop) setEv(e); }).catch(() => undefined);
    load();
    const t = window.setInterval(load, 60_000);
    return () => { stop = true; window.clearInterval(t); };
  }, []);
  return ev;
}

function Stat({ n, label, bg }: { n: number; label: string; bg: string }) {
  return (
    <div style={{ flex: 1, background: bg, display: "flex", alignItems: "center", gap: 20, padding: "0 32px" }}>
      <span style={{ fontWeight: 800, fontSize: 96, lineHeight: 1 }}>{n}</span>
      <span style={{ fontWeight: 700, fontSize: 34 }}>{label}</span>
    </div>
  );
}

export default function Home({ cameras, events, onOpen }: { cameras: Camera[]; events: EventItem[]; onOpen: (i: number) => void }) {
  const [hero, setHero] = useState(0);
  const heroBtn = useRef<HTMLButtonElement>(null);
  const refocus = useRef(false);
  useEffect(() => { if (refocus.current) { heroBtn.current?.focus(); refocus.current = false; } }, [hero]);

  const today = events.filter((e) => e.startTime >= startOfDay(Date.now() / 1000));
  const count = (g: string) => today.filter((e) => labelGroup(e.label) === g).length;
  const last = events[0];
  const others = cameras.map((c, i) => ({ c, i })).filter((x) => x.i !== hero).slice(0, 3);
  const hc = cameras[hero];
  if (!hc) return <div className="tv-msg">No cameras</div>;
  const lastFor = (name: string) => events.find((e) => e.camera === name);

  return (
    <div className="tv-row" style={{ flex: 1 }}>
      <div className="tv-col" style={{ flex: 3 }}>
        <button type="button" data-f ref={heroBtn} className="tv-col" style={{ flex: 1, background: "none" }} onClick={() => onOpen(hero)}>
          <div className="tv-pic" style={{ flex: 1, width: "100%" }}><LivePic camera={hc} quality="sub" /></div>
          <div className="tv-label" style={{ width: "100%" }}>
            <div><b>{hc.label}</b><span>{lastFor(hc.name) ? `${lastFor(hc.name)!.label} · ${clockOf(lastFor(hc.name)!.startTime)}` : "No recent activity"}</span></div>
            <div className="tv-live">Live</div>
          </div>
        </button>
        <div className="tv-row" style={{ height: 148, flex: "none" }}>
          <Stat n={count("person")} label="People" bg="#d9512c" />
          <Stat n={count("car")} label="Cars" bg="#23586e" />
          <Stat n={count("animal")} label="Animals" bg="#1f7f86" />
          <div style={{ flex: 1, background: "#e8dcc3", color: "#1b1a16", padding: "0 32px", display: "flex", flexDirection: "column", justifyContent: "center" }}>
            <span style={{ fontWeight: 500, fontSize: 24 }}>Last alert</span>
            <span style={{ fontWeight: 800, fontSize: 56, lineHeight: 1 }}>{last ? `${clockOf(last.startTime)} ${last.cameraLabel}` : "None"}</span>
          </div>
        </div>
      </div>
      <div className="tv-col" style={{ flex: 1 }}>
        {others.map(({ c, i }) => (
          <button key={c.name} type="button" data-f className="tv-col" style={{ flex: 1, background: "none" }} onClick={() => { refocus.current = true; setHero(i); }}>
            <div className="tv-pic" style={{ flex: 1, width: "100%" }}><SnapImg camera={c} height={360} every={3000} /></div>
            <div className="tv-label" style={{ width: "100%" }}>
              <div><b>{c.label}</b><span>{lastFor(c.name) ? `${lastFor(c.name)!.label} · ${clockOf(lastFor(c.name)!.startTime)}` : ""}</span></div>
              <div className="tv-live">Live</div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
