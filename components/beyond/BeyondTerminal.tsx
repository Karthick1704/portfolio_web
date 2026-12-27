"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { hobbies, type Hobby } from "@/data/hobbies";
import { withBasePath } from "@/lib/deployment";
import { SectionHeading } from "@/components/section-heading";
import { ArtistScene, ExplorerScene, GamerScene } from "./scenes";
import { Compass, Emblem, Isle, Ship } from "./grandline";

const SCENES = { artist: ArtistScene, gamer: GamerScene, explorer: ExplorerScene } as const;

function Decoration({ kind }: { kind: Hobby["key"] }) {
  if (kind === "artist") {
    return (
      <svg className="bt-deco bt-stroke" viewBox="0 0 220 60" aria-hidden="true">
        <path d="M8 44 C26 30 40 30 52 40 C62 26 78 24 90 36 M120 20 q9 -8 18 0 q9 -8 18 0 M170 34 q7 -6 14 0 q7 -6 14 0" pathLength={1} />
      </svg>
    );
  }
  if (kind === "gamer") {
    return (
      <svg className="bt-deco bt-pad" viewBox="0 0 48 30" aria-hidden="true">
        <path d="M9 9 C9 5 13 4 16 4.5 L32 4.5 C35 4 39 5 39 9 L41.5 20 C42 25 37.5 26.5 34.5 23.5 L30 19 L18 19 L13.5 23.5 C10.5 26.5 6 25 6.5 20 Z" fill="none" stroke="currentColor" />
        <path d="M14 10.5 v5 M11.5 13 h5" stroke="currentColor" strokeLinecap="round" />
        <circle className="bt-pad-a" cx="33" cy="10" r="1.6" /><circle className="bt-pad-b" cx="36" cy="13" r="1.6" /><circle className="bt-pad-c" cx="30" cy="13" r="1.6" /><circle className="bt-pad-d" cx="33" cy="16" r="1.6" />
      </svg>
    );
  }
  return (
    <div className="bt-deco bt-nav" aria-hidden="true">
      <Compass />
      <span>35.3606° N<br />138.7274° E</span>
    </div>
  );
}

export function BeyondTerminal() {
  const section = useRef<HTMLElement>(null);
  const [active, setActive] = useState<number | null>(null);
  const [live, setLive] = useState(false);
  const reduce = useReducedMotion();

  // Run the ambient animations (waves, ship, compass) only while the section is on screen.
  useEffect(() => {
    const el = section.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setLive(entry.isIntersecting), { rootMargin: "120px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const onMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse" || reduce) return;
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--px", ((e.clientX - r.left) / r.width * 2 - 1).toFixed(3));
    e.currentTarget.style.setProperty("--py", ((e.clientY - r.top) / r.height * 2 - 1).toFixed(3));
  };
  const onLeave = (e: React.PointerEvent<HTMLElement>) => {
    e.currentTarget.style.removeProperty("--px");
    e.currentTarget.style.removeProperty("--py");
    setActive(null);
  };

  return (
    <section ref={section} id="beyond" className="section bt" data-live={live || undefined} aria-labelledby="beyond-title">
      <SectionHeading eyebrow="06 / BEYOND" title="Beyond the Terminal." note="Code is what I do. Curiosity is who I am." />
      <span id="beyond-title" className="sr-only">Beyond the Terminal: hobbies</span>

      <div className="bt-grid">
        {hobbies.map((h, i) => {
          const Scene = SCENES[h.key];
          return (
            <motion.article
              key={h.key}
              className={`bt-card bt-${h.key}${h.cutout ? " has-cutout" : ""}${active === i ? " is-active" : ""}`}
              tabIndex={0}
              aria-labelledby={`bt-t-${h.key}`}
              aria-describedby={`bt-d-${h.key}`}
              initial={reduce ? false : { opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.8, delay: i * 0.14, ease: [0.16, 1, 0.3, 1] }}
              onPointerEnter={() => setActive(i)}
              onPointerMove={onMove}
              onPointerLeave={onLeave}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
            >
              {h.cutout ? (
                <div className="bt-stage">
                  <span className="bt-aura" aria-hidden="true" />
                  {h.key === "gamer" && <span className="bt-ring" aria-hidden="true" />}
                  <picture className="bt-figure">
                    <source type="image/webp" srcSet={withBasePath(h.cutout.webp)} />
                    <img src={withBasePath(h.cutout.png)} width={h.cutout.width} height={h.cutout.height} alt={h.cutout.alt} loading="lazy" decoding="async" />
                  </picture>
                  <Decoration kind={h.key} />
                </div>
              ) : (
                <>
                  <div className="bt-media"><Scene /></div>
                  <div className="bt-shade" aria-hidden="true" />
                  <Decoration kind={h.key} />
                </>
              )}
              <div className="bt-body">
                <span className="bt-num" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                <p className="bt-cat">{h.category}</p>
                <h3 id={`bt-t-${h.key}`}>{h.title}</h3>
                <div className="bt-desc-wrap"><p id={`bt-d-${h.key}`} className="bt-desc">{h.description}</p></div>
              </div>
            </motion.article>
          );
        })}
      </div>

      <div className="bt-line" aria-hidden="true">
        <div className="bt-motto">
          <Compass className="bt-motto-compass" />
          <p>Every great journey begins with curiosity.</p>
        </div>
        <div className="bt-sea">
          <svg className="bt-route" viewBox="0 0 1000 40" preserveAspectRatio="none"><path d="M0 22 C120 8 220 34 333 20 S560 6 667 22 S880 34 1000 16" vectorEffect="non-scaling-stroke" /></svg>
          <div className="bt-isles">
            {hobbies.map((h, i) => (
              <div key={h.key} className={`bt-isle${active === i ? " is-active" : ""}`}>
                <Isle />
                <span>{String(i + 1).padStart(2, "0")} · {h.isle}</span>
              </div>
            ))}
          </div>
          <div className="bt-waves"><span /><span /></div>
          <div className="bt-ship"><div className="bt-ship-bob"><Ship /></div></div>
        </div>
        <Emblem />
      </div>
    </section>
  );
}
