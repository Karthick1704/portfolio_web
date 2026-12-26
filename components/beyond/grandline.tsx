/* Original Grand Line motifs: compass, emblem, ship and islands. No borrowed artwork. */

export function Compass({ className = "" }: { className?: string }) {
  return (
    <svg className={`bt-compass ${className}`} viewBox="0 0 48 48" aria-hidden="true">
      <circle cx="24" cy="24" r="21" fill="none" stroke="currentColor" strokeOpacity=".45" />
      <circle cx="24" cy="24" r="17" fill="none" stroke="currentColor" strokeOpacity=".2" strokeDasharray="1.5 3.2" />
      <g stroke="currentColor" strokeOpacity=".6" strokeLinecap="round">
        <path d="M24 3.5v4M24 40.5v4M3.5 24h4M40.5 24h4" />
      </g>
      <text x="24" y="13.5" textAnchor="middle" fontSize="5.5" fill="currentColor" opacity=".8" fontFamily="var(--font-mono)">N</text>
      <g className="bt-needle">
        <path d="M24 9 L27.2 24 L20.8 24 Z" fill="#f87171" />
        <path d="M24 39 L27.2 24 L20.8 24 Z" fill="currentColor" opacity=".55" />
        <circle cx="24" cy="24" r="1.8" fill="#0b1020" stroke="currentColor" strokeWidth=".8" />
      </g>
    </svg>
  );
}

/** Personal emblem: a pencil and a compass needle crossed like a sailor's insignia, with a small controller at the centre, inside a rope ring. */
export function Emblem() {
  return (
    <svg className="bt-emblem" viewBox="0 0 64 64" role="img" aria-label="Personal emblem: a pencil and a compass needle crossed behind a small game controller">
      <circle cx="32" cy="32" r="30" fill="none" stroke="currentColor" strokeOpacity=".55" strokeDasharray="2.6 2" />
      <circle cx="32" cy="32" r="26.5" fill="none" stroke="currentColor" strokeOpacity=".2" />
      <g transform="rotate(-45 32 32)" stroke="currentColor" strokeLinejoin="round">
        <path d="M32 9 L34.6 14 L34.6 52 L29.4 52 L29.4 14 Z" fill="#0b1020" />
        <path d="M32 9 L34.6 14 L29.4 14 Z" fill="currentColor" />
        <path d="M29.4 47.5 H34.6" strokeOpacity=".6" />
      </g>
      <g transform="rotate(45 32 32)" stroke="currentColor" strokeLinejoin="round">
        <path d="M32 8 L35 32 L32 56 L29 32 Z" fill="#0b1020" />
        <path d="M32 8 L35 32 L29 32 Z" fill="#f87171" fillOpacity=".75" stroke="none" />
      </g>
      <g transform="translate(32 33) scale(.62) translate(-32 -32)">
        <path d="M17 29 C17 24 21.5 22.5 25 23 L39 23 C42.5 22.5 47 24 47 29 L48.6 37.5 C49 42 44.5 43.4 41.6 40.6 L37.6 36.6 L26.4 36.6 L22.4 40.6 C19.5 43.4 15 42 15.4 37.5 Z" fill="#0b1020" stroke="currentColor" strokeWidth="1.6" />
        <path d="M22.5 27.5 v5 M20 30 h5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="40" cy="28" r="1.5" fill="currentColor" /><circle cx="43" cy="31" r="1.5" fill="currentColor" />
      </g>
    </svg>
  );
}

/** A small caravel silhouette with a curled bow, in the spirit of a cheerful little sheep-headed ship. */
export function Ship() {
  return (
    <svg className="bt-ship-svg" viewBox="0 0 64 48" aria-hidden="true">
      <path d="M30 6 L30 30" stroke="currentColor" strokeWidth="1.4" />
      <path d="M30 5.5 L38 7.8 L30 10" fill="currentColor" opacity=".8" />
      <path d="M19.5 11 Q30 14.5 40.5 11 L40.5 25 Q30 28.5 19.5 25 Z" fill="currentColor" opacity=".55" />
      <path d="M22 13 Q30 15.6 38 13" fill="none" stroke="currentColor" strokeOpacity=".5" />
      <path d="M44 16 L44 29 L51 29 Z" fill="currentColor" opacity=".4" />
      <rect x="6" y="24.5" width="10" height="4.5" rx="1" fill="currentColor" opacity=".75" />
      <path d="M3 29 L59 29 C56 37 46 41 32 41 C18 41 8 37 3 29 Z" fill="currentColor" />
      <path d="M8 32 L54 32" stroke="#050811" strokeOpacity=".5" />
      <path d="M58 29 C62.5 27.5 63.5 22 60.5 21 C57.6 20 56.4 23.4 58.4 24.4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

export function Isle() {
  return (
    <svg className="bt-isle-svg" viewBox="0 0 64 34" aria-hidden="true">
      <ellipse cx="32" cy="29" rx="27" ry="3.2" fill="currentColor" opacity=".18" />
      <path d="M8 28 C16 17 26 15 34 18 C42 15 52 20 57 28 Z" fill="currentColor" opacity=".55" />
      <path d="M36 17 C36.5 11 38 7 40 4" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <path d="M40 4 C35 2 32 4 31 6 M40 4 C44 1 48 3 49 5 M40 4 C38 0 34 -0.5 33 1 M40 4 C45 4.5 47 8 46.5 10" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  );
}
