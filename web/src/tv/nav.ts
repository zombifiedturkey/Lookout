import { useEffect } from "react";

// D-pad focus: arrow keys move focus to the nearest [data-f] element in that direction.
// Elements that use the arrows themselves (the timeline) call preventDefault in their own handler.
export function useSpatialNav(): void {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      const dir = ({ ArrowLeft: "l", ArrowRight: "r", ArrowUp: "u", ArrowDown: "d" } as Record<string, string>)[e.key];
      if (!dir) return;
      const active = document.activeElement as HTMLElement | null;
      if (active && active.tagName === "INPUT" && (dir === "l" || dir === "r")) return;
      const modal = document.querySelector(".tv-modal");
      const all = Array.from((modal ?? document).querySelectorAll<HTMLElement>("[data-f]")).filter((el) => el.offsetParent !== null || el === active);
      if (all.length === 0) return;
      e.preventDefault();
      if (!active || !all.includes(active)) {
        all[0].focus();
        return;
      }
      const scale = active.getBoundingClientRect().width / (active.offsetWidth || 1) || 1;
      const a = active.getBoundingClientRect();
      const ac = { x: a.left + a.width / 2, y: a.top + a.height / 2 };
      let best: HTMLElement | null = null;
      let bestScore = Infinity;
      for (const el of all) {
        if (el === active) continue;
        const r = el.getBoundingClientRect();
        const c = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
        let main: number;
        let side: number;
        if (dir === "r") { main = r.left - a.right + 1 * scale; side = Math.abs(c.y - ac.y); if (c.x <= ac.x) continue; }
        else if (dir === "l") { main = a.left - r.right + 1 * scale; side = Math.abs(c.y - ac.y); if (c.x >= ac.x) continue; }
        else if (dir === "d") { main = r.top - a.bottom + 1 * scale; side = Math.abs(c.x - ac.x); if (c.y <= ac.y) continue; }
        else { main = a.top - r.bottom + 1 * scale; side = Math.abs(c.x - ac.x); if (c.y >= ac.y) continue; }
        const score = Math.max(0, main) + side * 3;
        if (score < bestScore) { bestScore = score; best = el; }
      }
      best?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}
