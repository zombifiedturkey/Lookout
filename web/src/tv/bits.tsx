import { useEffect, useState, type ReactNode } from "react";
import { useSnapshot } from "../hooks/useSnapshot";
import LiveVideo, { type LiveState } from "../components/LiveVideo";
import type { Camera } from "../api";

export type Tab = "home" | "live" | "playback" | "events" | "saved";
export const TABS: { id: Tab; name: string }[] = [
  { id: "home", name: "Cameras" }, { id: "live", name: "Live" }, { id: "playback", name: "Playback" },
  { id: "events", name: "Events" }, { id: "saved", name: "Saved" },
];

const P: Record<string, ReactNode> = {
  play: <path d="M6 3 L21 12 L6 21Z" />,
  pause: <><rect x="5" y="3" width="5" height="18" /><rect x="14" y="3" width="5" height="18" /></>,
  left: <path d="M18 3 L6 12 L18 21Z" />,
  right: <path d="M6 3 L18 12 L6 21Z" />,
  back10: <><path d="M12 4 L3 12 L12 20Z" /><path d="M22 4 L13 12 L22 20Z" /></>,
  fwd10: <><path d="M2 4 L11 12 L2 20Z" /><path d="M12 4 L21 12 L12 20Z" /></>,
  prev: <><rect x="3" y="3" width="4" height="18" /><path d="M21 3 L8 12 L21 21Z" /></>,
  next: <><rect x="17" y="3" width="4" height="18" /><path d="M3 3 L16 12 L3 21Z" /></>,
};
export function Icon({ n, size = 36 }: { n: keyof typeof P; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">{P[n]}</svg>;
}

export function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = window.setInterval(() => setNow(new Date()), 20_000); return () => window.clearInterval(t); }, []);
  return now;
}

export function TopBar({ tab, onTab }: { tab: Tab; onTab: (t: Tab) => void }) {
  const now = useNow();
  return (
    <div className="tv-top">
      <div className="logo">Lookout</div>
      {TABS.map((t) => (
        <button key={t.id} type="button" data-f className={tab === t.id ? "tv-sel" : ""} onClick={() => onTab(t.id)}>{t.name}</button>
      ))}
      <div className="date">{now.toLocaleDateString("en-AU", { weekday: "short", day: "numeric", month: "short" })}</div>
      <div className="clock">{now.toLocaleTimeString("en-AU", { hour: "2-digit", minute: "2-digit", hour12: false })}</div>
    </div>
  );
}

export function SnapImg({ camera, height = 360, every = 2500 }: { camera: Camera; height?: number; every?: number }) {
  const { src } = useSnapshot(camera.name, height, every, true);
  return src ? <img alt={camera.label} src={src} /> : null;
}

// Live picture; falls back to stills if the browser cannot play the stream.
export function LivePic({ camera, quality }: { camera: Camera; quality: "main" | "sub" }) {
  const [state, setState] = useState<LiveState>("connecting");
  useEffect(() => setState("connecting"), [camera.name, quality]);
  return (
    <>
      {state !== "live" && <SnapImg camera={camera} height={quality === "sub" ? 480 : 1080} every={1500} />}
      <LiveVideo camera={camera.name} quality={quality} onState={setState} />
    </>
  );
}

export const clockOf = (sec: number) => new Date(sec * 1000).toLocaleTimeString("en-AU", { hour: "2-digit", minute: "2-digit", hour12: false });
export const startOfDay = (sec: number) => { const d = new Date(sec * 1000); d.setHours(0, 0, 0, 0); return Math.floor(d.getTime() / 1000); };
