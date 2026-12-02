"use client";

import { useState, useSyncExternalStore } from "react";
import { motion, AnimatePresence } from "motion/react";
import { CinematicIntro } from "@/components/CinematicIntro";

type GateState = "intro" | "portfolio";

// Remembered for the browser tab's session, so coming back from another page
// (e.g. /about or /play) skips the intro. A fresh visit still gets it.
const UNLOCK_KEY = "portfolio-unlocked";
const noopSubscribe = () => () => {};
const readUnlocked = () => {
  try { return window.sessionStorage.getItem(UNLOCK_KEY) === "1"; } catch { return false; }
};
export const rememberUnlocked = () => {
  try { window.sessionStorage.setItem(UNLOCK_KEY, "1"); } catch { /* storage blocked: intro simply plays again */ }
};

/** Opens the portfolio with the cinematic intro video. The puzzle game now lives at /play. */
export function PortfolioGate({ children }: { children: React.ReactNode }) {
  const [rawStage, setStage] = useState<GateState>("intro");
  const alreadyUnlocked = useSyncExternalStore(noopSubscribe, readUnlocked, () => false);
  const stage: GateState = alreadyUnlocked ? "portfolio" : rawStage;
  const [flashing, setFlashing] = useState(false);

  return (
    <>
      {stage === "intro" && (
        <div key="intro" style={{ position: "relative", zIndex: 900 }}>
          <CinematicIntro
            onSnap={() => setFlashing(true)}
            onComplete={() => { rememberUnlocked(); setStage("portfolio"); }}
          />
        </div>
      )}

      {stage === "portfolio" && (
        <motion.div key="portfolio" initial={{ opacity: 1 }} animate={{ opacity: 1 }}>
          {children}
        </motion.div>
      )}

      {/* Global white flash: starts solid white (the intro ends on white), then fades to reveal the home screen */}
      <AnimatePresence>
        {flashing && (
          <motion.div
            key="white-flash"
            className="global-white-flash"
            initial={{ opacity: 1 }}
            animate={{ opacity: 0 }}
            transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
            onAnimationComplete={() => setFlashing(false)}
          />
        )}
      </AnimatePresence>
    </>
  );
}
