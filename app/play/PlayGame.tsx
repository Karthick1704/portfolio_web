"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PortfolioLock, rememberUnlocked } from "@/components/PortfolioLock";

/** The module puzzle, now an optional game instead of a gate in front of the portfolio. */
export function PlayGame() {
  const router = useRouter();
  return (
    <main className="play-page">
      <Link className="play-back" href="/"><ArrowLeft aria-hidden="true" /> Back to portfolio</Link>
      <PortfolioLock onUnlock={() => { rememberUnlocked(); router.push("/"); }} />
    </main>
  );
}
