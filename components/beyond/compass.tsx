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
