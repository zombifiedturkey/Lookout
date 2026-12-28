import { useCallback, useEffect, useState } from "react";
import { checkSession, fetchCameras, login, type Camera } from "../api";
import "./tv.css";
import { useSpatialNav } from "./nav";
import { TopBar, type Tab } from "./bits";
import Home, { useTodayEvents } from "./Home";
import Live from "./Live";
import Playback from "./Playback";
import { ClipModal, Events, Saved, type Playing } from "./Library";

declare global { interface Window { __tvBack?: () => boolean } }

function useFit() {
  useEffect(() => {
    document.documentElement.classList.add("tv");
    const fit = () => {
      const s = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
      const el = document.getElementById("tv-stage");
      if (el) el.style.transform = `translate(${(window.innerWidth - 1920 * s) / 2}px, ${(window.innerHeight - 1080 * s) / 2}px) scale(${s})`;
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  });
}

function TvLogin({ onDone }: { onDone: () => void }) {
  const [pw, setPw] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const go = () => login(pw).then(onDone).catch((e: Error) => setErr(e.message));
  return (
    <div className="tv-login">
      <div className="tv-top" style={{ width: 900, height: 120 }}><div className="logo" style={{ flex: 1, fontSize: 84 }}>Lookout</div></div>
      <input data-f type="password" autoFocus value={pw} placeholder="Password" onChange={(e) => setPw(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") void go(); }} />
      <button type="button" data-f onClick={() => void go()} style={{ width: 900, height: 96, fontWeight: 800, fontSize: 48, background: "#fff3e6", color: "#1b0d08" }}>Sign in</button>
      {err && <div style={{ width: 900, background: "#2b2a27", color: "#f2a07a", fontWeight: 700, fontSize: 34, padding: "16px 32px" }}>{err}</div>}
    </div>
  );
}

function Shell() {
  const [tab, setTab] = useState<Tab>("home");
  const [cameras, setCameras] = useState<Camera[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [camIdx, setCamIdx] = useState(0);
  const [playAt, setPlayAt] = useState<number | null>(null);
  const [modal, setModal] = useState<Playing | null>(null);
  const events = useTodayEvents();

  useEffect(() => { fetchCameras().then(setCameras).catch((e: Error) => setErr(e.message)); }, []);


  useEffect(() => {
    window.__tvBack = () => {
      if (modal) { setModal(null); return true; }
      if (tab !== "home") { setTab("home"); return true; }
      return false;
    };
    const k = (e: KeyboardEvent) => { if (e.key === "Escape" || e.key === "BrowserBack" || e.key === "GoBack") { if (window.__tvBack?.()) e.preventDefault(); } };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [modal, tab]);

  const openLive = useCallback((i: number) => { setCamIdx(i); setTab("live"); }, []);
  const openPlayback = useCallback((i: number, t: number) => { setCamIdx(i); setPlayAt(t); setTab("playback"); }, []);

  if (err) return <div className="tv-msg" style={{ color: "#f2a07a" }}>Couldn't load cameras: {err}</div>;
  if (!cameras) return <div className="tv-msg">Loading…</div>;
  return (
    <>
      <TopBar tab={tab} onTab={(t) => { if (t === "playback") setPlayAt(null); setTab(t); }} />
      {tab === "home" && <Home cameras={cameras} events={events} onOpen={openLive} />}
      {tab === "live" && <Live cameras={cameras} index={camIdx} events={events} onIndex={setCamIdx} onPlayback={openPlayback} />}
      {tab === "playback" && <Playback key={`${camIdx}-${playAt ?? "now"}`} cameras={cameras} index={camIdx} startAt={playAt} onIndex={(i) => { setPlayAt(null); setCamIdx(i); }} />}
      {tab === "events" && <Events events={events} onPlay={setModal} />}
      {tab === "saved" && <Saved onPlay={setModal} />}
      {modal && <ClipModal p={modal} onClose={() => setModal(null)} />}
    </>
  );
}

export default function TvApp() {
  const [auth, setAuth] = useState<"checking" | "needed" | "ok">("checking");
  useFit();
  useSpatialNav();
  useEffect(() => { checkSession().then((ok) => setAuth(ok ? "ok" : "needed")).catch(() => setAuth("needed")); }, []);
  return (
    <div id="tv-stage" className="tv-stage">
      {auth === "checking" && <div className="tv-msg">Loading…</div>}
      {auth === "needed" && <TvLogin onDone={() => setAuth("ok")} />}
      {auth === "ok" && <Shell />}
    </div>
  );
}
