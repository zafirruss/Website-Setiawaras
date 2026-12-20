import type { ArtKind } from "@/lib/featured";

/**
 * Ilustrasi vektor untuk destinasi wisata unggulan (dipakai selama belum ada foto asli berizin).
 * Ringan (SVG inline, tanpa unduhan gambar) dan ditandai jelas sebagai "Ilustrasi".
 */

function Cave() {
  return (
    <svg viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Ilustrasi Goa Ranggawulung">
      <defs>
        <linearGradient id="cv-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#dfeccb" />
          <stop offset="1" stopColor="#f6f3e2" />
        </linearGradient>
        <linearGradient id="cv-rock" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5d7a49" />
          <stop offset="1" stopColor="#2e4a2c" />
        </linearGradient>
        <radialGradient id="cv-glow" cx="0.5" cy="0.62" r="0.5">
          <stop offset="0" stopColor="#f5d98a" stopOpacity="0.95" />
          <stop offset="0.55" stopColor="#c9a24f" stopOpacity="0.45" />
          <stop offset="1" stopColor="#1d2f1c" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="cv-water" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#7fb7b0" />
          <stop offset="1" stopColor="#4f8f8a" />
        </linearGradient>
      </defs>
      <rect width="800" height="500" fill="url(#cv-sky)" />
      <path d="M0 220 Q120 150 240 190 T480 170 T800 200 V500 H0Z" fill="#a9c68a" opacity="0.6" />
      <path d="M0 250 Q160 200 300 235 T600 220 T800 240 V500 H0Z" fill="#86a96a" opacity="0.7" />
      {/* tebing goa */}
      <path d="M60 500 C70 300 170 150 400 140 C630 150 730 300 740 500Z" fill="url(#cv-rock)" />
      <path d="M150 500 C170 340 260 250 400 245 C540 250 630 340 650 500Z" fill="#1d2f1c" />
      <ellipse cx="400" cy="400" rx="230" ry="150" fill="url(#cv-glow)" className="art-glow" />
      {/* stalaktit menyerupai wayang */}
      <g fill="#46613b">
        <path d="M250 262 l14 0 l-7 70z" />
        <path d="M290 250 l18 0 l-6 54 l4 10 l-8 22 l-6 -26z" />
        <path d="M336 246 l20 0 l-10 92z" />
        <path d="M380 244 c10 0 18 6 16 14 l-4 6 l6 10 l-12 50 l-12 -50 l6 -10 l-4 -6 c-2 -8 4 -14 4 -14z" />
        <path d="M428 246 l20 0 l-10 80z" />
        <path d="M470 250 l18 0 l-4 30 l8 8 l-12 40 l-6 -40 l4 -8z" />
        <path d="M514 258 l14 0 l-7 58z" />
      </g>
      {/* aliran air tingkat bawah */}
      <path d="M210 470 C300 440 360 470 420 455 S560 440 600 470 V500 H200Z" fill="url(#cv-water)" opacity="0.9" />
      <path d="M260 478 q30 -8 60 0 M420 470 q30 -8 60 0" stroke="#d7efe9" strokeWidth="3" fill="none" strokeLinecap="round" className="art-ripple" />
      {/* pepohonan */}
      <g fill="#3f6a35">
        <circle cx="70" cy="215" r="34" />
        <circle cx="110" cy="200" r="26" />
        <circle cx="720" cy="210" r="34" />
        <circle cx="680" cy="196" r="24" />
      </g>
    </svg>
  );
}

function Waterfall() {
  return (
    <svg viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Ilustrasi Curug Nini">
      <defs>
        <linearGradient id="wf-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#cfe5df" />
          <stop offset="1" stopColor="#f3f2e2" />
        </linearGradient>
        <linearGradient id="wf-cliff" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6b7f52" />
          <stop offset="1" stopColor="#3b5230" />
        </linearGradient>
        <linearGradient id="wf-water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f4fbfa" />
          <stop offset="1" stopColor="#a9d6d0" />
        </linearGradient>
      </defs>
      <rect width="800" height="500" fill="url(#wf-sky)" />
      <path d="M0 170 Q150 110 300 150 T600 120 T800 150 V500 H0Z" fill="#9fc08a" opacity="0.55" />
      {/* tebing bertingkat tiga */}
      <path d="M220 60 H580 V170 H610 V270 H640 V380 H160 V270 H190 V170 H220Z" fill="url(#wf-cliff)" />
      <path d="M220 170 H580 M190 270 H610" stroke="#2e4a2c" strokeWidth="6" opacity="0.45" />
      {/* air terjun tiga undakan */}
      <g fill="url(#wf-water)" className="art-fall">
        <path d="M350 60 H450 L456 170 H344Z" />
        <path d="M336 170 H464 L472 270 H328Z" />
        <path d="M320 270 H480 L490 380 H310Z" />
      </g>
      <g stroke="#ffffff" strokeWidth="3" strokeLinecap="round" opacity="0.8" className="art-streaks">
        <path d="M370 70 V160 M400 66 V164 M430 70 V160" />
        <path d="M356 180 V262 M392 178 V264 M428 178 V264 M452 180 V262" />
        <path d="M340 280 V372 M380 278 V374 M420 278 V374 M460 280 V372" />
      </g>
      {/* kolam & sungai */}
      <ellipse cx="400" cy="395" rx="190" ry="34" fill="#8cc5be" />
      <path d="M260 410 C330 440 300 470 360 500 H460 C430 470 470 440 540 410Z" fill="#7fb7b0" />
      <g fill="#ffffff" opacity="0.7" className="art-mist">
        <circle cx="330" cy="382" r="16" />
        <circle cx="470" cy="384" r="18" />
        <circle cx="400" cy="376" r="22" />
      </g>
      {/* sawah bertingkat */}
      <g>
        <path d="M0 400 Q120 380 240 410 V500 H0Z" fill="#a8cc6e" />
        <path d="M0 440 Q120 420 240 450" stroke="#7da34a" strokeWidth="4" fill="none" />
        <path d="M560 410 Q680 380 800 400 V500 H560Z" fill="#a8cc6e" />
        <path d="M560 450 Q680 420 800 440" stroke="#7da34a" strokeWidth="4" fill="none" />
      </g>
      {/* pohon kakao */}
      <g>
        <rect x="96" y="300" width="10" height="70" fill="#6b4f33" />
        <circle cx="101" cy="290" r="40" fill="#4c7a3d" />
        <ellipse cx="88" cy="320" rx="6" ry="10" fill="#c98a3a" />
        <ellipse cx="114" cy="314" rx="6" ry="10" fill="#d9a145" />
        <rect x="690" y="300" width="10" height="70" fill="#6b4f33" />
        <circle cx="695" cy="290" r="40" fill="#4c7a3d" />
        <ellipse cx="706" cy="320" rx="6" ry="10" fill="#c98a3a" />
      </g>
    </svg>
  );
}

function Durian() {
  return (
    <svg viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Ilustrasi durian dari kebun warga">
      <defs>
        <linearGradient id="du-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e7f0d2" />
          <stop offset="1" stopColor="#f7f2df" />
        </linearGradient>
        <radialGradient id="du-fruit" cx="0.4" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#c7d66a" />
          <stop offset="1" stopColor="#7d9a34" />
        </radialGradient>
      </defs>
      <rect width="800" height="500" fill="url(#du-bg)" />
      <path d="M0 380 Q200 340 400 370 T800 360 V500 H0Z" fill="#a9c68a" />
      {/* pohon durian */}
      <rect x="120" y="170" width="26" height="230" fill="#6b4f33" />
      <circle cx="133" cy="150" r="95" fill="#4c7a3d" />
      <circle cx="70" cy="190" r="55" fill="#3f6a35" />
      <circle cx="200" cy="185" r="60" fill="#3f6a35" />
      <g fill="#94ad45">
        <ellipse cx="100" cy="215" rx="14" ry="18" />
        <ellipse cx="170" cy="225" rx="13" ry="17" />
      </g>
      {/* durian utama */}
      <g className="art-bob">
        <ellipse cx="470" cy="300" rx="150" ry="130" fill="url(#du-fruit)" />
        <g fill="#6a8a2b">
          {Array.from({ length: 9 }).map((_, r) =>
            Array.from({ length: 9 }).map((__, c) => {
              const x = 350 + c * 30 + (r % 2) * 15;
              const y = 190 + r * 26;
              const dx = (x - 470) / 150;
              const dy = (y - 300) / 130;
              if (dx * dx + dy * dy > 0.82) return null;
              return <path key={`${r}-${c}`} d={`M${x} ${y - 9} L${x + 7} ${y + 6} L${x - 7} ${y + 6}Z`} />;
            }),
          )}
        </g>
        <path d="M470 172 q-4 -30 12 -46" stroke="#6b4f33" strokeWidth="10" fill="none" strokeLinecap="round" />
      </g>
      {/* durian terbelah */}
      <g>
        <path d="M640 420 q60 -90 120 0z" fill="#86a33a" />
        <ellipse cx="700" cy="405" rx="44" ry="18" fill="#f4d266" />
        <ellipse cx="686" cy="400" rx="14" ry="10" fill="#f9e08a" />
        <ellipse cx="714" cy="404" rx="14" ry="10" fill="#f9e08a" />
      </g>
    </svg>
  );
}

function Cattle() {
  return (
    <svg viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Ilustrasi ternak sapi BUMDes">
      <defs>
        <linearGradient id="ca-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#dbeccc" />
          <stop offset="1" stopColor="#f6f3e2" />
        </linearGradient>
      </defs>
      <rect width="800" height="500" fill="url(#ca-bg)" />
      <path d="M0 300 Q200 250 400 285 T800 270 V500 H0Z" fill="#a8cc6e" />
      <path d="M0 360 Q240 330 480 355 T800 350 V500 H0Z" fill="#94bb5c" />
      {/* kandang */}
      <path d="M560 170 L680 110 L800 170 V300 H560Z" fill="#c9a46a" />
      <path d="M545 175 L680 100 L815 175" stroke="#8a6a3c" strokeWidth="16" fill="none" strokeLinejoin="round" />
      <rect x="640" y="210" width="80" height="90" fill="#8a6a3c" />
      {/* pagar */}
      <g stroke="#8a6a3c" strokeWidth="8" strokeLinecap="round">
        <path d="M30 330 H520 M30 365 H520" />
        {Array.from({ length: 9 }).map((_, i) => (
          <path key={i} d={`M${40 + i * 60} 310 V390`} />
        ))}
      </g>
      {/* sapi */}
      {[
        { x: 170, y: 360, s: 1 },
        { x: 380, y: 380, s: 0.85 },
      ].map((c, i) => (
        <g key={i} transform={`translate(${c.x} ${c.y}) scale(${c.s})`} className={i === 0 ? "art-bob" : undefined}>
          <rect x="-90" y="-70" width="180" height="90" rx="40" fill="#f4efe4" />
          <ellipse cx="-30" cy="-40" rx="28" ry="20" fill="#8a6a3c" />
          <ellipse cx="45" cy="-10" rx="22" ry="16" fill="#8a6a3c" />
          <rect x="-70" y="5" width="18" height="60" rx="6" fill="#e6dfcf" />
          <rect x="50" y="5" width="18" height="60" rx="6" fill="#e6dfcf" />
          <g transform="translate(100 -60)">
            <rect x="-10" y="-10" width="70" height="60" rx="26" fill="#f4efe4" />
            <ellipse cx="38" cy="38" rx="26" ry="16" fill="#e9b8a6" />
            <circle cx="22" cy="10" r="6" fill="#2e3a2a" />
            <path d="M-4 -6 q-20 -14 -28 4 M50 -6 q20 -14 28 4" stroke="#d8c9a8" strokeWidth="9" fill="none" strokeLinecap="round" />
          </g>
        </g>
      ))}
    </svg>
  );
}

function Homestay() {
  return (
    <svg viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Ilustrasi homestay desa wisata">
      <defs>
        <linearGradient id="hs-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2f4a5c" />
          <stop offset="0.6" stopColor="#7b8f8a" />
          <stop offset="1" stopColor="#e9e3c8" />
        </linearGradient>
      </defs>
      <rect width="800" height="500" fill="url(#hs-bg)" />
      <circle cx="640" cy="110" r="54" fill="#f6e7a6" className="art-glow" />
      <g fill="#fff" opacity="0.7">
        <circle cx="120" cy="80" r="2.5" />
        <circle cx="260" cy="50" r="2" />
        <circle cx="420" cy="90" r="2.5" />
        <circle cx="520" cy="40" r="2" />
      </g>
      <path d="M0 330 Q160 250 330 300 T800 280 V500 H0Z" fill="#4c7a3d" />
      <path d="M0 390 Q220 350 440 380 T800 370 V500 H0Z" fill="#6e9a4c" />
      {/* rumah panggung */}
      <g transform="translate(250 190)">
        <path d="M-30 90 L150 -10 L330 90Z" fill="#7a4e2e" />
        <rect x="0" y="90" width="300" height="130" fill="#d9b382" />
        <g stroke="#b88d5a" strokeWidth="3">
          {Array.from({ length: 9 }).map((_, i) => (
            <path key={i} d={`M${20 + i * 32} 92 V218`} />
          ))}
        </g>
        <rect x="40" y="120" width="70" height="55" rx="4" fill="#f9d977" className="art-glow" />
        <rect x="190" y="120" width="70" height="55" rx="4" fill="#f9d977" className="art-glow" />
        <rect x="125" y="140" width="50" height="80" fill="#7a4e2e" />
        <g fill="#6b4f33">
          <rect x="10" y="220" width="14" height="40" />
          <rect x="143" y="220" width="14" height="40" />
          <rect x="276" y="220" width="14" height="40" />
        </g>
        <path d="M110 260 h80 l10 30 h-100z" fill="#a37a4c" />
      </g>
      <g fill="#3f6a35">
        <circle cx="140" cy="330" r="46" />
        <circle cx="660" cy="335" r="50" />
      </g>
    </svg>
  );
}

function Bricks() {
  const rows = [0, 1, 2, 3, 4];
  return (
    <svg viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Ilustrasi bata cetak dari tailing mangan">
      <defs>
        <linearGradient id="br-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e6e8dc" />
          <stop offset="1" stopColor="#f5f1e3" />
        </linearGradient>
      </defs>
      <rect width="800" height="500" fill="url(#br-bg)" />
      {/* tumpukan tailing */}
      <path d="M40 420 Q140 250 260 420Z" fill="#5b5a5e" />
      <path d="M90 420 Q150 300 230 420Z" fill="#46454a" />
      <g fill="#7b7a80">
        <circle cx="120" cy="380" r="6" />
        <circle cx="170" cy="350" r="5" />
        <circle cx="200" cy="395" r="6" />
      </g>
      {/* panah proses */}
      <g className="art-flow">
        <path d="M290 330 H390" stroke="#5f8a3e" strokeWidth="10" strokeLinecap="round" strokeDasharray="4 22" />
        <path d="M385 305 L420 330 L385 355" fill="none" stroke="#5f8a3e" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      {/* tumpukan bata */}
      <g transform="translate(450 190)">
        {rows.map((r) =>
          Array.from({ length: 3 }).map((_, c) => {
            const off = r % 2 ? 45 : 0;
            if (r % 2 && c === 2) return null;
            return (
              <g key={`${r}-${c}`}>
                <rect x={off + c * 92} y={r * 46} width="86" height="40" rx="4" fill={r % 2 ? "#8e8a86" : "#a29d97"} />
                <rect x={off + c * 92 + 6} y={r * 46 + 6} width="74" height="6" rx="3" fill="#ffffff" opacity="0.25" />
              </g>
            );
          }),
        )}
      </g>
      <path d="M0 440 H800 V500 H0Z" fill="#c9c3b2" />
      <g fill="#5f8a3e">
        <path d="M620 160 q20 -40 50 -40 q-6 34 -50 40z" />
        <path d="M620 160 q-18 -32 -44 -30 q6 28 44 30z" />
      </g>
    </svg>
  );
}

const ART = { cave: Cave, waterfall: Waterfall, durian: Durian, cattle: Cattle, homestay: Homestay, bricks: Bricks };

export default function FeaturedArt({ kind, label = true }: { kind: ArtKind; label?: boolean }) {
  const Art = ART[kind];
  return (
    <div className={`wisata-art art-${kind}`}>
      <Art />
      {label && <span className="art-label">Ilustrasi</span>}
    </div>
  );
}
