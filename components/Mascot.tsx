type Outfit = { slot: string; icon: string }[];
/** Linh vật mặt trăng TunMoon, có thể đeo phụ kiện. */
export function Mascot({ outfit = [], sleeping = false, className = "h-56 w-56" }: { outfit?: Outfit; sleeping?: boolean; className?: string }) {
  const on = (slot: string) => outfit.find((o) => o.slot === slot)?.icon;
  const head = on("head");
  const eyes = on("eyes");
  const side = on("side");
  return (
    <svg className={className} viewBox="0 0 240 240" fill="none" role="img" aria-label="Linh vật mặt trăng TunMoon">
      <defs>
        <radialGradient id="tm-moon" cx="40%" cy="35%" r="65%"><stop offset="0%" stopColor="#fffdf0" /><stop offset="55%" stopColor="#ffe57f" /><stop offset="100%" stopColor="#fbbf24" /></radialGradient>
        <linearGradient id="tm-cap" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#003380" /><stop offset="100%" stopColor="#1d4ed8" /></linearGradient>
      </defs>
      <circle cx="120" cy="130" r="76" fill="url(#tm-moon)" stroke="#f59e0b" strokeWidth="3" />
      <g fill="#f59e0b"><circle cx="80" cy="108" r="10" opacity=".18" /><circle cx="164" cy="156" r="12" opacity=".16" /><circle cx="152" cy="104" r="6" opacity=".14" /></g>
      {sleeping ? (
        <path d="M86 130c5 7 15 7 20 0M134 130c5 7 15 7 20 0" stroke="#1e293b" strokeWidth="5" strokeLinecap="round" />
      ) : (
        <><circle cx="96" cy="130" r="8" fill="#1e293b" /><circle cx="144" cy="130" r="8" fill="#1e293b" /><circle cx="93" cy="127" r="2.8" fill="#fff" /><circle cx="141" cy="127" r="2.8" fill="#fff" /></>
      )}
      <g fill="#fb7185" opacity=".5"><ellipse cx="79" cy="146" rx="10" ry="6" /><ellipse cx="161" cy="146" rx="10" ry="6" /></g>
      <path d="M104 148C110 160 130 160 136 148" stroke="#1e293b" strokeWidth="5" strokeLinecap="round" />
      {eyes && !sleeping && <use href={`/hinh.svg#${eyes}`} x="74" y="82" width="92" height="92" />}
      {head ? (
        <use href={`/hinh.svg#${head}`} x="76" y="6" width="88" height="88" />
      ) : (
        <g transform="rotate(-10 120 72)">
          <path d="M84 56V76C84 85 100 92 120 92C140 92 156 85 156 76V56H84Z" fill="#002868" />
          <path d="M120 28L56 54L120 80L184 54L120 28Z" fill="url(#tm-cap)" stroke="#38bdf8" strokeWidth="2.5" />
          <circle cx="120" cy="54" r="5" fill="#fbbf24" />
          <path d="M120 54L168 62L172 94" stroke="#fbbf24" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /><circle cx="172" cy="96" r="6" fill="#f59e0b" />
        </g>
      )}
      <path d="M58 206C50 206 44 200 44 192C44 185 49 179 56 178C60 169 69 163 80 163C88 163 96 167 101 174C106 170 113 168 120 168C129 168 137 172 142 179C147 175 154 173 161 173C172 173 182 181 184 192C191 193 196 198 196 205C196 213 189 218 180 218H62Z" fill="#fff" stroke="#bae6fd" strokeWidth="2.5" />
      {side && <use href={`/hinh.svg#${side}`} x="176" y="136" width="62" height="62" />}
    </svg>
  );
}
