/* Original illustrated scenes for the hobby cards. All artwork is drawn here in SVG. */

const sketchHatch = Array.from({ length: 16 }, (_, i) => {
  const t = i / 15, px = 140 + 50 * t, py = 95 + 65 * t;
  return `M${px.toFixed(1)} ${(py + 3).toFixed(1)} L${(px - 7).toFixed(1)} ${(py + 21).toFixed(1)}`;
}).join(" ");
const sketchWater = [[40, 214, 120], [70, 224, 150], [34, 236, 96], [118, 246, 110], [60, 256, 70]]
  .map(([x, y, w]) => `M${x} ${y} q${w / 4} -2 ${w / 2} 0 t${w / 2} 0`).join(" ");

export function ArtistScene() {
  return (
    <svg className="bt-svg" viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Illustration: a graphite pencil resting on a sketchbook beside a half-finished mountain sketch, lit by a warm desk lamp">
      <defs>
        <linearGradient id="bt-a-desk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1b140f" /><stop offset="1" stopColor="#09080a" /></linearGradient>
        <radialGradient id="bt-a-lamp" cx=".82" cy=".02" r=".95"><stop offset="0" stopColor="#ffbf73" stopOpacity=".42" /><stop offset=".55" stopColor="#6b4527" stopOpacity=".12" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
        <linearGradient id="bt-a-paper" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f1eadc" /><stop offset="1" stopColor="#cfc5b1" /></linearGradient>
        <linearGradient id="bt-a-pencil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4a505b" /><stop offset=".45" stopColor="#262a31" /><stop offset="1" stopColor="#101216" /></linearGradient>
        <filter id="bt-a-grain" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="4" /><feColorMatrix values="0 0 0 0 .2  0 0 0 0 .17  0 0 0 0 .13  0 0 0 .22 0" /></filter>
        <filter id="bt-a-soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="7" /></filter>
      </defs>
      <rect width="300" height="400" fill="url(#bt-a-desk)" />
      <rect width="300" height="400" fill="url(#bt-a-lamp)" />
      <g transform="translate(150 190) rotate(-9) translate(-120 -150)">
        <rect x="10" y="16" width="240" height="300" rx="5" fill="#000" opacity=".55" filter="url(#bt-a-soft)" />
        <rect width="240" height="300" rx="4" fill="url(#bt-a-paper)" />
        <rect width="240" height="300" rx="4" filter="url(#bt-a-grain)" />
        {Array.from({ length: 17 }, (_, i) => <circle key={i} cx="11" cy={16 + i * 16.5} r="3.1" fill="#120f0d" />)}
        <g fill="none" stroke="#2c2926" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="172" cy="68" r="23" strokeWidth="1.1" opacity=".65" />
          <circle cx="173.5" cy="67" r="24.5" strokeWidth=".7" opacity=".3" />
          <path d="M30 190 L80 120 L105 145 L140 95 L190 160 L215 140 L236 176" strokeWidth="1.7" opacity=".8" />
          <path d="M32 192 L81 123 L106 147 L141 98 L191 163 L216 143 L236 179" strokeWidth=".8" opacity=".35" />
          <path d="M128 112 L140 95 L153 114 M68 137 L80 120 L90 131" strokeWidth=".9" opacity=".6" />
          <path d={sketchHatch} strokeWidth=".8" opacity=".45" />
          <path d={sketchWater} strokeWidth=".9" opacity=".5" />
          <path d="M60 266 C100 256 130 270 168 259" strokeWidth="2.4" opacity=".85" />
        </g>
      </g>
      <g fill="#2a2725" opacity=".6"><circle cx="222" cy="296" r="1" /><circle cx="229" cy="292" r=".7" /><circle cx="219" cy="301" r=".6" /><circle cx="233" cy="299" r=".8" /></g>
      <g transform="translate(214 289) rotate(38)">
        <rect x="24" y="-1" width="196" height="13" rx="2" fill="#000" opacity=".45" filter="url(#bt-a-soft)" />
        <path d="M0 0 L22 -5.5 L22 5.5 Z" fill="#d7b48b" />
        <path d="M0 0 L7 -1.8 L7 1.8 Z" fill="#26292d" />
        <rect x="22" y="-5.5" width="196" height="11" fill="url(#bt-a-pencil)" />
        <rect x="22" y="-2.6" width="196" height="1.1" fill="#fff" opacity=".14" />
        <rect x="200" y="-5.5" width="18" height="11" fill="#8d96a3" />
        <rect x="202" y="-5.5" width="2" height="11" fill="#c7ced8" opacity=".7" />
      </g>
    </svg>
  );
}

const keyRows = Array.from({ length: 4 }, (_, r) => {
  const y = 305 + r * 8.2, left = 64 - r * 5.2, right = 236 + r * 5.2, n = 14, w = (right - left) / n;
  return Array.from({ length: n }, (_, k) => ({ x: left + k * w + 0.7, y, w: w - 1.4 }));
}).flat();

export function GamerScene() {
  return (
    <svg className="bt-svg" viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Illustration: a dark gaming setup with a glowing monitor showing a dusk game world, an RGB-lit keyboard and a controller on the desk">
      <defs>
        <radialGradient id="bt-g-l" cx=".12" cy=".55" r=".55"><stop offset="0" stopColor="#c026d3" stopOpacity=".42" /><stop offset="1" stopColor="#c026d3" stopOpacity="0" /></radialGradient>
        <radialGradient id="bt-g-r" cx=".9" cy=".45" r=".55"><stop offset="0" stopColor="#06b6d4" stopOpacity=".4" /><stop offset="1" stopColor="#06b6d4" stopOpacity="0" /></radialGradient>
        <linearGradient id="bt-g-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1e1b4b" /><stop offset=".55" stopColor="#7c3aed" /><stop offset=".95" stopColor="#fb923c" /></linearGradient>
        <linearGradient id="bt-g-rgb" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#f43f5e" /><stop offset=".25" stopColor="#f59e0b" /><stop offset=".5" stopColor="#22c55e" /><stop offset=".75" stopColor="#06b6d4" /><stop offset="1" stopColor="#8b5cf6" /></linearGradient>
        <filter id="bt-g-blur" x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="8" /></filter>
      </defs>
      <rect width="300" height="400" fill="#06060b" />
      <rect width="300" height="400" fill="url(#bt-g-l)" />
      <rect width="300" height="400" fill="url(#bt-g-r)" />
      <ellipse cx="150" cy="262" rx="125" ry="20" fill="#7c3aed" opacity=".22" filter="url(#bt-g-blur)" />
      <rect x="36" y="66" width="228" height="148" rx="7" fill="#0c0c12" stroke="#24243a" />
      <svg x="42" y="72" width="216" height="130" viewBox="0 0 216 130">
        <rect width="216" height="130" fill="url(#bt-g-sky)" />
        <circle cx="150" cy="86" r="22" fill="#fdba74" opacity=".92" />
        <path d="M0 96 L30 70 L52 88 L84 58 L118 92 L148 74 L182 94 L216 70 L216 130 L0 130Z" fill="#3b0764" />
        <path d="M84 58 L96 80 L118 92 Z M30 70 L40 84 L52 88 Z M148 74 L160 88 L182 94 Z" fill="#581c87" opacity=".8" />
        <path d="M0 112 L40 98 L76 110 L120 96 L160 108 L216 98 L216 130 L0 130Z" fill="#1e0b3a" />
        <rect x="8" y="8" width="46" height="4" rx="1" fill="#ffffff22" /><rect x="8" y="8" width="34" height="4" rx="1" fill="#22c55e" />
        <rect x="8" y="15" width="30" height="3" rx="1" fill="#38bdf8" opacity=".85" />
        <circle cx="198" cy="20" r="11" fill="#00000066" stroke="#ffffff66" strokeWidth=".8" /><circle cx="198" cy="20" r="1.6" fill="#f43f5e" />
        <path d="M105 61 h6 M108 58 v6" stroke="#fff" strokeOpacity=".7" strokeWidth="1" />
        <path d="M0 0 L216 0 L120 130 L0 130Z" fill="#fff" opacity=".035" />
      </svg>
      <rect x="142" y="214" width="16" height="24" fill="#111119" />
      <ellipse cx="150" cy="240" rx="46" ry="6" fill="#14141f" />
      <path d="M56 302 L244 302 L268 342 L32 342 Z" fill="url(#bt-g-rgb)" opacity=".55" filter="url(#bt-g-blur)" className="bt-g-underglow" />
      <path d="M60 300 L240 300 L262 338 L38 338 Z" fill="#0f0f17" stroke="#26263a" />
      <g>{keyRows.map((k, i) => <rect key={i} x={k.x} y={k.y} width={k.w} height="6.2" rx="1" fill="#1b1b29" />)}</g>
      <path d="M60 300 L240 300 L262 338 L38 338 Z" fill="url(#bt-g-rgb)" opacity=".16" />
      <g transform="translate(86 366) rotate(-12)">
        <ellipse cx="0" cy="24" rx="48" ry="6" fill="#7c3aed" opacity=".25" filter="url(#bt-g-blur)" />
        <path d="M-40 -10 C-40 -22 -28 -26 -16 -24 L16 -24 C28 -26 40 -22 40 -10 L44 14 C46 26 34 30 26 22 L16 10 L-16 10 L-26 22 C-34 30 -46 26 -44 14 Z" fill="#15151f" stroke="#30304a" />
        <path d="M-27 -12 h6 v-6 h4 v6 h6 v4 h-6 v6 h-4 v-6 h-6 Z" fill="#2c2c40" />
        <g className="bt-g-buttons"><circle cx="24" cy="-16" r="3" fill="#38bdf8" /><circle cx="31" cy="-9" r="3" fill="#f472b6" /><circle cx="17" cy="-9" r="3" fill="#a3e635" /><circle cx="24" cy="-2" r="3" fill="#facc15" /></g>
        <circle cx="-9" cy="2" r="5" fill="#0b0b12" stroke="#30304a" /><circle cx="9" cy="2" r="5" fill="#0b0b12" stroke="#30304a" />
      </g>
    </svg>
  );
}

const stars = Array.from({ length: 34 }, (_, i) => {
  const r = (n: number) => { const x = Math.sin(i * 91.7 + n * 13.3) * 43758.5453; return x - Math.floor(x); };
  return { x: r(1) * 300, y: r(2) * 150, s: 0.4 + r(3) * 0.9, o: 0.25 + r(4) * 0.6 };
});

export function ExplorerScene() {
  return (
    <svg className="bt-svg" viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Illustration: a lone traveller with a backpack standing on a ridge at dawn, looking toward a snow-capped mountain above a sea of mist">
      <defs>
        <linearGradient id="bt-e-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#050a1a" /><stop offset=".42" stopColor="#0f1e42" /><stop offset=".64" stopColor="#2d4f7c" /><stop offset=".76" stopColor="#d99a6c" /><stop offset=".86" stopColor="#f3cfa3" /></linearGradient>
        <radialGradient id="bt-e-sun" cx=".6" cy=".66" r=".4"><stop offset="0" stopColor="#ffd9a8" stopOpacity=".7" /><stop offset="1" stopColor="#ffd9a8" stopOpacity="0" /></radialGradient>
        <linearGradient id="bt-e-mist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#dbe7f5" stopOpacity="0" /><stop offset=".5" stopColor="#dbe7f5" stopOpacity=".22" /><stop offset="1" stopColor="#dbe7f5" stopOpacity="0" /></linearGradient>
      </defs>
      <rect width="300" height="400" fill="url(#bt-e-sky)" />
      <rect width="300" height="400" fill="url(#bt-e-sun)" />
      <g fill="#fff">{stars.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.s} opacity={s.o} />)}</g>
      <g className="bt-layer" style={{ "--d": 3 } as React.CSSProperties}>
        <path d="M-10 262 L40 222 L70 238 L104 214 L150 268 L150 300 L-10 300Z" fill="#2a4672" opacity=".85" />
        <path d="M84 300 L172 158 L180 154 L188 158 L276 300 Z" fill="#3a5c8a" />
        <path d="M160 178 L172 158 L180 154 L188 158 L201 179 L194 174 L188 182 L181 173 L174 183 L167 174 Z" fill="#eef4ff" opacity=".92" />
        <path d="M180 154 L188 158 L201 179 L194 174 L188 182 L181 173 Z" fill="#c4d4ec" opacity=".7" />
        <path d="M236 300 L282 232 L310 250 L310 300 Z" fill="#2a4672" opacity=".85" />
      </g>
      <rect y="236" width="300" height="44" fill="url(#bt-e-mist)" />
      <g className="bt-layer" style={{ "--d": 7 } as React.CSSProperties}>
        <path d="M-20 284 C30 258 80 264 120 272 C160 280 200 256 240 263 C272 268 292 258 320 264 L320 420 L-20 420Z" fill="#162a4c" />
        <g fill="#0f1f3a">{[18, 30, 44, 212, 226, 240, 255].map((x, i) => <path key={x} d={`M${x} ${276 - (i % 3) * 3} l5 -14 l5 14 Z`} />)}</g>
      </g>
      <g className="bt-layer" style={{ "--d": 12 } as React.CSSProperties}>
        <path d="M-20 336 C40 314 90 300 130 296 C170 292 210 300 250 318 C278 330 300 336 320 340 L320 420 L-20 420Z" fill="#070b16" />
        <g fill="#070b16">
          <rect x="142.6" y="266" width="5.2" height="10.5" rx="1.6" />
          <rect x="146.4" y="264.5" width="7.2" height="14" rx="2" />
          <circle cx="150.2" cy="260.6" r="3.3" />
        </g>
        <g stroke="#070b16" strokeLinecap="round" fill="none">
          <path d="M148.4 277 L147.2 295 M152.2 277 L154.4 295" strokeWidth="2.7" />
          <path d="M153.4 268 L156.8 277" strokeWidth="2" />
          <path d="M157 276 L161.5 296" strokeWidth=".9" />
        </g>
        <g stroke="#0c1426" strokeWidth="1" strokeLinecap="round">{[30, 38, 60, 230, 246, 270].map(x => <path key={x} d={`M${x} 360 l-2 -7 M${x} 360 l2 -8 M${x} 360 l5 -5`} />)}</g>
      </g>
    </svg>
  );
}
