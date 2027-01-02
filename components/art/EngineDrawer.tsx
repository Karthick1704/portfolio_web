"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Cpu, X } from "lucide-react";
import { EngineReadout } from "./fx";

const stack = [
  { name: "WebGL2 + GLSL", role: "Hand-written fragment shader: domain-warped fractal noise drawn as contour lines that bend around your cursor and drift as you scroll." },
  { name: "Three.js", role: "The hero origami folds from real crease geometry, solved in code so the paper never stretches or tears. The on-call pager is a 3D model built the same way: beveled chassis, a canvas-driven LCD that lights the bezel, raycast buttons, and a simulated 2 AM page." },
  { name: "Web Audio API", role: "Pager beeps and the soft \"piyo-piyo\" all-clear chirp are synthesized live; no audio files." },
  { name: "Motion", role: "Spring physics and scroll-linked animation: the timeline spine, reveals and progress bar." },
  { name: "Next.js 16 + React 19", role: "App Router with a fully static export, so every page ships pre-rendered." },
  { name: "TypeScript + Tailwind CSS", role: "Typed end to end, with CSS scroll-driven animations where the browser supports them." },
  { name: "GitHub Actions", role: "Every push to main builds and deploys the site to GitHub Pages." },
] as const;

/**
 * "Under the hood": a small floating chip button that opens a panel with the
 * live WebGL stats and the stack behind the site. Also opens on #engine links.
 */
export function EngineDrawer() {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();

  // Footer and old "#engine" links open the panel instead of scrolling.
  useEffect(() => {
    const check = () => {
      if (window.location.hash !== "#engine") return;
      setOpen(true);
      history.replaceState(null, "", window.location.pathname + window.location.search);
    };
    // Same-page links are handled by the router without a hashchange event, so catch the click itself.
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || !a.hash || a.hash !== "#engine" || a.pathname !== window.location.pathname) return;
      e.preventDefault();
      setOpen(true);
    };
    const id = window.setTimeout(check, 0);
    window.addEventListener("hashchange", check);
    document.addEventListener("click", onClick, true);
    return () => { window.clearTimeout(id); window.removeEventListener("hashchange", check); document.removeEventListener("click", onClick, true); };
  }, []);

  useEffect(() => {
    if (!open) return;
    panel.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); button.current?.focus(); } };
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!panel.current?.contains(t) && !button.current?.contains(t)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("pointerdown", onDown); };
  }, [open]);

  return (
    <>
      <button
        ref={button}
        type="button"
        className={`engine-fab${open ? " open" : ""}`}
        aria-expanded={open}
        aria-controls="engine-panel"
        onClick={() => setOpen(o => !o)}
      >
        <Cpu aria-hidden="true" />
        <span className="engine-fab-label">Under the hood</span>
        <i className="engine-fab-dot" aria-hidden="true" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            ref={panel}
            id="engine-panel"
            className="engine-panel"
            role="dialog"
            aria-label="Under the hood: how this site is built"
            tabIndex={-1}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          >
            <header className="engine-panel-head">
              <div>
                <p>Under the hood</p>
                <h2>How this site is built</h2>
              </div>
              <button type="button" onClick={() => { setOpen(false); button.current?.focus(); }} aria-label="Close"><X aria-hidden="true" /></button>
            </header>
            <p className="engine-panel-lede">The backdrop is generative art, computed per pixel, every frame, on your graphics card.</p>
            <EngineReadout />
            <ul className="engine-panel-stack">
              {stack.map(item => <li key={item.name}><b>{item.name}</b><span>{item.role}</span></li>)}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
