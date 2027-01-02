"use client";

import { ArrowUpRight, Info, Pause, Play, Repeat, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { OrigamiSceneHandle } from "./OrigamiScene";
import { origamiFigures, type OrigamiFigure } from "./origamiFigures";

const SPEEDS = [0.5, 1, 1.5, 2] as const;
const pad = (n: number) => String(n).padStart(2, "0");

/** Small folded-paper glyphs for the figure tabs. */
const GLYPHS: Record<OrigamiFigure["id"], string> = {
  crane: "M3 6 L8 13 L12 9 L16 13 L21 5 M8 13 L12 18 L16 13 M12 9 L12 18 M21 5 L22 8",
  plane: "M2 11 L22 4 L13 20 L10.5 13.5 Z M22 4 L10.5 13.5",
  boat: "M2 11 L7 19 H17 L22 11 L12 14 Z M7.5 12.6 L12 5 L16.5 12.6 M12 5 V14",
  fox: "M4 3 L9 8 H15 L20 3 L19.5 13 L12 21 L4.5 13 Z M9 15 L12 21 L15 15",
  kabuto: "M12 4 L20 15 H4 Z M12 4 L7.5 15 M12 4 L16.5 15 M6.5 11.5 L2 7 M17.5 11.5 L22 7 M4 15 L6 19 H18 L20 15",
  frog: "M7 8 L12 3 L17 8 V15 L12 18 L7 15 Z M7 10 L3 7 M17 10 L21 7 M7 15 L3 20 M17 15 L21 20",
  lily: "M12 20 C8 16 8 9 12 3 C16 9 16 16 12 20 Z M12 20 C7 20 3 15 3 9 C7 10 10 13 12 20 M12 20 C17 20 21 15 21 9 C17 10 14 13 12 20",
};

function Guide({ figure, onClose }: { figure: OrigamiFigure; onClose: () => void }) {
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => { close.current?.focus(); }, []);
  return (
    <div className="og-guide" role="dialog" aria-modal="true" aria-labelledby="og-guide-title" onKeyDown={e => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } }}>
      <header>
        <div>
          <h3 id="og-guide-title">{figure.name}</h3>
          <p>{figure.steps.length} steps · {figure.difficulty}</p>
        </div>
        <button ref={close} type="button" className="og-icon" onClick={onClose} aria-label="Close folding guide"><X aria-hidden="true" /></button>
      </header>
      {figure.youtubeId ? (
        <div className="og-video">
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${figure.youtubeId}?rel=0`}
            title={figure.youtubeTitle}
            loading="lazy"
            allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        </div>
      ) : (
        <ol className="og-steps">{figure.steps.map((s, i) => <li key={i}>{s.label}</li>)}</ol>
      )}
      <a href={figure.youtubeUrl} target="_blank" rel="noopener noreferrer">
        {figure.youtubeId ? "Open on YouTube" : `Find a video guide: ${figure.youtubeTitle}`}
        <ArrowUpRight aria-hidden="true" /><span className="sr-only"> (opens in a new tab)</span>
      </a>
    </div>
  );
}

export function OrigamiWidget() {
  const stage = useRef<HTMLDivElement>(null);
  const slider = useRef<HTMLInputElement>(null);
  const infoButton = useRef<HTMLButtonElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const scene = useRef<OrigamiSceneHandle | null>(null);
  const [active, setActive] = useState(0);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<number>(1);
  const [loop, setLoop] = useState(true);
  const [guide, setGuide] = useState(false);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const figure = origamiFigures[active];
  const count = figure.steps.length;

  useEffect(() => {
    const host = stage.current;
    if (!host) return;
    let gone = false;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Three.js loads after the hero text, so it never delays first paint.
    import("./OrigamiScene").then(({ createOrigamiScene }) => {
      if (gone) return;
      const handle = createOrigamiScene(host, {
        onProgress: p => {
          const el = slider.current;
          if (!el) return;
          el.value = String(p);
          el.style.setProperty("--fill", `${(p / Number(el.max)) * 100}%`);
        },
        onStep: setStep,
        onPlaying: setPlaying,
        onNext: () => setActive(i => (i + 1) % origamiFigures.length),
      }, reduced);
      scene.current = handle;
      // With reduced motion, show the finished crane and let the visitor drive.
      handle.setFigure(origamiFigures[0], reduced);
      if (!reduced) handle.play();
      setStatus("ready");
    }).catch(() => { if (!gone) setStatus("failed"); });
    return () => { gone = true; scene.current?.dispose(); scene.current = null; };
  }, []);

  const shown = useRef(0);
  useEffect(() => {
    if (shown.current === active) return;
    shown.current = active;
    scene.current?.setFigure(origamiFigures[active]);
  }, [active]);

  const choose = useCallback((i: number) => {
    const next = (i + origamiFigures.length) % origamiFigures.length;
    setStep(0);
    setActive(next);
    scene.current?.play();
  }, []);

  const closeGuide = () => { setGuide(false); scene.current?.setFrozen(false); };
  // Hand focus back once the card behind the guide is interactive again.
  const wasOpen = useRef(false);
  useEffect(() => {
    if (wasOpen.current && !guide) infoButton.current?.focus();
    wasOpen.current = guide;
  }, [guide]);

  return (
    <section className="og" aria-label="Interactive origami" data-status={status}>
      <div className="og-body" inert={guide}>
        <header className="og-head">
          <div>
            <h2>{figure.name}</h2>
            <p>{count} steps · {figure.difficulty}</p>
          </div>
          <button ref={infoButton} type="button" className="og-icon" onClick={() => { setGuide(true); scene.current?.setFrozen(true); }} aria-label={`Folding guide for the ${figure.name}`} aria-haspopup="dialog"><Info aria-hidden="true" /></button>
        </header>

        <div ref={stage} className="og-stage">
          {status === "failed" && <p className="og-failed">This 3D model needs WebGL, which your browser has turned off. The folding steps are in the guide.</p>}
        </div>

        <div className="og-tabs" role="radiogroup" aria-label="Choose a figure">
          {origamiFigures.map((f, i) => (
            <button
              key={f.id}
              ref={el => { tabs.current[i] = el; }}
              type="button"
              role="radio"
              aria-checked={i === active}
              aria-label={f.name}
              title={f.name}
              tabIndex={i === active ? 0 : -1}
              onClick={() => choose(i)}
              onKeyDown={e => {
                const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
                if (!d) return;
                e.preventDefault();
                const n = (i + d + origamiFigures.length) % origamiFigures.length;
                choose(n);
                tabs.current[n]?.focus();
              }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d={GLYPHS[f.id]} /></svg>
            </button>
          ))}
        </div>

        <p className="og-step"><b>STEP {pad(step + 1)} / {pad(count)}</b><span>{figure.steps[Math.min(step, count - 1)].label}</span></p>

        <input
          ref={slider}
          className="og-slider"
          type="range"
          min={0}
          max={count}
          step={0.01}
          defaultValue={0}
          style={{ "--steps": count } as React.CSSProperties}
          aria-label="Fold progress"
          aria-valuetext={`Step ${step + 1} of ${count}: ${figure.steps[Math.min(step, count - 1)].label}`}
          onChange={e => scene.current?.seek(Number(e.target.value))}
          onKeyDown={e => {
            // Arrow keys move in useful amounts; whole steps with Page Up and Page Down.
            const d = { ArrowRight: 0.1, ArrowUp: 0.1, ArrowLeft: -0.1, ArrowDown: -0.1, PageUp: 1, PageDown: -1 }[e.key];
            if (!d) return;
            e.preventDefault();
            scene.current?.seek(Number(e.currentTarget.value) + d);
          }}
        />

        <div className="og-controls">
          <button type="button" className="og-play" onClick={() => (playing ? scene.current?.pause() : scene.current?.play())} aria-label={playing ? "Pause" : "Play"}>
            {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
          </button>
          <div className="og-speed" role="group" aria-label="Playback speed">
            {SPEEDS.map(s => <button key={s} type="button" aria-pressed={speed === s} onClick={() => { setSpeed(s); scene.current?.setSpeed(s); }}>{s}x</button>)}
          </div>
          <button type="button" className="og-loop" aria-pressed={loop} onClick={() => { setLoop(!loop); scene.current?.setLoop(!loop); }} title={loop ? "Plays every figure in turn" : "Stays posed when finished"}>
            <Repeat aria-hidden="true" /> Loop
          </button>
        </div>
      </div>

      {guide && <Guide figure={figure} onClose={closeGuide} />}
    </section>
  );
}
