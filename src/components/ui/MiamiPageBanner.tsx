import type { ReactNode } from 'react';

interface Props {
  eyebrow?: string;
  title: ReactNode;
  subtitle?: string;
  meta?: string;
  /** hex color, e.g. '#5df2ff' */
  accent?: string;
  /** second accent for gradient variety */
  accent2?: string;
  children?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
}

export default function MiamiPageBanner({
  eyebrow,
  title,
  subtitle,
  meta,
  accent = '#5df2ff',
  accent2 = '#ff2d78',
  children,
  size = 'md',
}: Props) {
  const paddingY = size === 'sm' ? 'py-10 sm:py-12' : size === 'lg' ? 'py-20 sm:py-28' : 'py-14 sm:py-20';
  const h1Size  = size === 'sm' ? 'text-4xl sm:text-5xl' : size === 'lg' ? 'text-6xl sm:text-8xl' : 'text-5xl sm:text-6xl md:text-7xl';

  return (
    <div className="relative overflow-hidden">
      {/* ── Miami Sunset Sky ── */}
      <div
        className="absolute inset-0"
        style={{
          background: `
            linear-gradient(180deg,
              #020306 0%,
              #08051a 15%,
              #150828 28%,
              #2a0835 38%,
              #520a42 48%,
              #8b1848 56%,
              #c03020 64%,
              #d85510 70%,
              #b83808 76%,
              #601808 82%,
              #1a0810 90%,
              #060210 100%
            )
          `,
        }}
        aria-hidden
      />

      {/* Accent glow orbs */}
      <div
        className="absolute pointer-events-none"
        style={{
          top: '30%', left: '30%', transform: 'translate(-50%,-50%)',
          width: '600px', height: '300px',
          background: `radial-gradient(ellipse, ${accent}22 0%, transparent 70%)`,
          filter: 'blur(40px)',
        }}
        aria-hidden
      />
      <div
        className="absolute pointer-events-none"
        style={{
          top: '40%', right: '20%',
          width: '400px', height: '200px',
          background: `radial-gradient(ellipse, ${accent2}18 0%, transparent 70%)`,
          filter: 'blur(50px)',
        }}
        aria-hidden
      />

      {/* Horizon sun glow */}
      <div
        className="absolute pointer-events-none"
        style={{
          bottom: '18%', left: '50%', transform: 'translateX(-50%)',
          width: '900px', height: '180px',
          background: 'radial-gradient(ellipse at 50% 100%, rgba(255,160,20,0.5) 0%, rgba(255,60,20,0.25) 35%, rgba(200,10,60,0.1) 65%, transparent 80%)',
          filter: 'blur(16px)',
        }}
        aria-hidden
      />

      {/* Grid overlay */}
      <div className="absolute inset-0 grid-bg opacity-12 pointer-events-none" aria-hidden />

      {/* Stars (top 40%) */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: `
            radial-gradient(1px 1px at 10% 8%,  rgba(255,255,255,0.5)  0%, transparent 100%),
            radial-gradient(1px 1px at 22% 14%, rgba(255,255,255,0.35) 0%, transparent 100%),
            radial-gradient(2px 2px at 38% 6%,  rgba(255,255,255,0.45) 0%, transparent 100%),
            radial-gradient(1px 1px at 55% 11%, rgba(255,255,255,0.3)  0%, transparent 100%),
            radial-gradient(1px 1px at 70% 5%,  rgba(255,255,255,0.4)  0%, transparent 100%),
            radial-gradient(2px 2px at 85% 9%,  rgba(255,255,255,0.5)  0%, transparent 100%),
            radial-gradient(1px 1px at 94% 13%, rgba(255,255,255,0.35) 0%, transparent 100%),
            radial-gradient(1px 1px at 6%  20%, rgba(255,255,255,0.25) 0%, transparent 100%),
            radial-gradient(1px 1px at 46% 22%, rgba(255,255,255,0.2)  0%, transparent 100%),
            radial-gradient(1px 1px at 78% 18%, rgba(255,255,255,0.28) 0%, transparent 100%)
          `,
          maskImage: 'linear-gradient(to bottom, black 0%, black 25%, transparent 50%)',
          WebkitMaskImage: 'linear-gradient(to bottom, black 0%, black 25%, transparent 50%)',
        }}
        aria-hidden
      />

      {/* Mini City Silhouette */}
      <div className="absolute bottom-0 left-0 right-0 pointer-events-none" aria-hidden>
        <svg viewBox="0 0 1440 200" preserveAspectRatio="xMidYMax slice" className="w-full" style={{ height: '42%', maxHeight: '220px' }}>
          <defs>
            <linearGradient id="bannerCity" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0d0520" stopOpacity="0.95"/>
              <stop offset="100%" stopColor="#050210" stopOpacity="1"/>
            </linearGradient>
            <filter id="bannerGlow"><feGaussianBlur stdDeviation="1.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
          </defs>

          {/* Silhouette path — compact Miami skyline */}
          <path d="
            M0,200 L0,155 L15,155 L15,140 L24,140 L24,128 L30,128 L30,118 L35,118 L35,110
            L38,110 L38,104 L41,104 L41,110 L44,110 L44,118 L49,118 L49,128 L55,128 L55,140
            L64,140 L64,155 L80,155
            L95,155 L95,138 L106,138 L106,122 L114,122 L114,110 L120,110 L120,100
            L123,100 L123,93 L126,93 L126,88 L129,88 L129,93 L132,93 L132,100
            L138,100 L138,110 L144,110 L144,122 L152,122 L152,138 L163,138 L163,155
            L185,155 L185,136 L198,136 L198,120 L208,120 L208,106 L215,106 L215,96
            L219,96 L219,88 L222,88 L222,82 L225,82 L225,78 L228,78 L228,82 L231,82
            L231,88 L234,88 L234,96 L238,96 L238,106 L245,106 L245,120 L255,120 L255,136
            L268,136 L268,155 L290,155
            L308,155 L308,138 L320,138 L320,124 L330,124 L330,112 L337,112 L337,103
            L341,103 L341,96 L344,96 L344,90 L347,90 L347,85 L350,85 L350,90
            L353,90 L353,96 L356,96 L356,103 L360,103 L360,112 L367,112 L367,124
            L377,124 L377,138 L389,138 L389,155
            L415,155 L415,138 L427,138 L427,122 L437,122 L437,108 L444,108 L444,98
            L448,98 L448,90 L452,90 L452,84 L455,84 L455,79 L458,79 L458,84
            L461,84 L461,90 L465,90 L465,98 L469,98 L469,108 L476,108 L476,122
            L486,122 L486,138 L498,138 L498,155
            L520,155 L520,142 L530,142 L530,132 L538,132 L538,124 L543,124 L543,118
            L546,118 L546,112 L549,112 L549,118 L552,118 L552,124 L557,124 L557,132
            L565,132 L565,142 L575,142 L575,155
            L594,155 L594,138 L606,138 L606,122 L616,122 L616,108 L623,108 L623,98
            L627,98 L627,90 L631,90 L631,84 L634,84 L634,79 L637,79 L637,84
            L640,84 L640,90 L644,90 L644,98 L648,98 L648,108 L655,108 L655,122
            L665,122 L665,138 L677,138 L677,155
            L700,155 L700,140 L712,140 L712,126 L722,126 L722,114 L729,114 L729,104
            L733,104 L733,97 L736,97 L736,91 L740,91 L740,86 L743,86 L743,91
            L746,91 L746,97 L749,97 L749,104 L753,104 L753,114 L760,114 L760,126
            L770,126 L770,140 L782,140 L782,155
            L806,155 L806,138 L818,138 L818,122 L828,122 L828,108 L835,108 L835,98
            L839,98 L839,90 L843,90 L843,84 L846,84 L846,79 L849,79 L849,84
            L852,84 L852,90 L856,90 L856,98 L860,98 L860,108 L867,108 L867,122
            L877,122 L877,138 L889,138 L889,155
            L910,155 L910,142 L922,142 L922,130 L932,130 L932,120 L939,120 L939,112
            L943,112 L943,118 L947,118 L947,112 L950,112 L950,120 L957,120 L957,130
            L967,130 L967,142 L978,142 L978,155
            L1000,155 L1000,140 L1012,140 L1012,126 L1022,126 L1022,114 L1029,114
            L1029,104 L1033,104 L1033,97 L1036,97 L1036,91 L1040,91 L1040,86
            L1043,86 L1043,91 L1046,91 L1046,97 L1049,97 L1049,104 L1053,104
            L1053,114 L1060,114 L1060,126 L1070,126 L1070,140 L1082,140 L1082,155
            L1104,155 L1104,143 L1114,143 L1114,134 L1122,134 L1122,127 L1127,127
            L1127,143 L1134,143 L1134,155
            L1155,155 L1155,143 L1165,143 L1165,135 L1172,135 L1172,128 L1177,128
            L1177,143 L1184,143 L1184,155
            L1205,155 L1205,148 L1215,148 L1215,160 L1230,160 L1230,148 L1244,148
            L1244,160 L1258,160 L1258,148 L1272,148 L1272,155
            L1300,155 L1300,162 L1320,162 L1320,155 L1350,155 L1350,160 L1380,160
            L1380,155 L1440,155 L1440,200 Z
          " fill="url(#bannerCity)"/>

          {/* Neon spires */}
          <g filter="url(#bannerGlow)">
            <polygon points="38,100 41,90 44,100" fill="#ff2d78" opacity="0.95"/>
            <polygon points="123,88 126,76 129,88" fill="#5df2ff" opacity="0.95"/>
            <polygon points="222,78 225,66 228,78" fill="#ffd37a" opacity="0.95"/>
            <polygon points="344,86 347,74 350,86" fill="#ff2d78" opacity="0.95"/>
            <polygon points="452,80 455,68 458,80" fill="#5df2ff" opacity="0.95"/>
            <polygon points="549,108 552,98 555,108" fill="#ffd37a" opacity="0.9"/>
            <polygon points="631,80 634,68 637,80" fill="#ff2d78" opacity="0.95"/>
            <polygon points="736,82 740,70 743,82" fill="#5df2ff" opacity="0.95"/>
            <polygon points="843,80 846,68 849,80" fill="#ffd37a" opacity="0.95"/>
            <polygon points="1040,82 1043,70 1046,82" fill="#ff2d78" opacity="0.95"/>
          </g>

          {/* Neon window lights */}
          <g opacity="0.7">
            {[41,126,225,347,455,634,740,846,1043].map((cx, i) => (
              <g key={i}>
                <rect x={cx-10} y={100+(i%3)*10} width="4" height="5" rx="0.5" fill="#f5a020" opacity={0.6}/>
                <rect x={cx+6}  y={108+(i%2)*8}  width="4" height="5" rx="0.5" fill="#5df2ff" opacity={0.5}/>
              </g>
            ))}
          </g>

          {/* Palm trees (compact) */}
          {([{x:88},{x:290},{x:515},{x:700},{x:900},{x:1100},{x:1280}] as {x:number}[]).map(({x}, i) => (
            <g key={i} transform={`translate(${x},160)`} opacity="0.9">
              <path d={`M0,0 Q${i%2===0?-2:2},-25 1,-44`} stroke="#0d0818" strokeWidth="3" fill="none" strokeLinecap="round"/>
              {[0,50,100,150,200,250].map((a, fi) => (
                <path key={fi}
                  d={`M1,-44 Q${1+Math.cos(a*Math.PI/180)*14},${-44+Math.sin(a*Math.PI/180)*8-4} ${1+Math.cos(a*Math.PI/180)*22},${-44+Math.sin(a*Math.PI/180)*13-2}`}
                  stroke="#0d1810" strokeWidth="1.8" fill="none" strokeLinecap="round" opacity="0.85"/>
              ))}
            </g>
          ))}

          {/* Water shimmer */}
          <rect x="0" y="160" width="1440" height="40" fill="#050210" opacity="0.95"/>
          {[164,170,176].map((y, i) => (
            <line key={i} x1="0" y1={y} x2="1440" y2={y} stroke={i%2===0?'#ff2d78':'#5df2ff'} strokeWidth="0.4" opacity="0.12"/>
          ))}
        </svg>
      </div>

      {/* Scanlines */}
      <div className="absolute inset-0 scanlines pointer-events-none opacity-30" aria-hidden />

      {/* Bottom fade */}
      <div
        className="absolute bottom-0 left-0 right-0 h-16 pointer-events-none"
        style={{ background: 'linear-gradient(to bottom, transparent, #08131a)' }}
        aria-hidden
      />

      {/* Content */}
      <div className={`relative z-10 mx-auto max-w-7xl px-4 sm:px-6 ${paddingY} text-center`}>
        {eyebrow && (
          <div className="flex items-center justify-center gap-2 mb-3">
            <span className="live-dot" aria-hidden />
            <span className="font-mono text-[0.62rem] tracking-[0.35em] uppercase" style={{ color: accent }}>
              {eyebrow}
            </span>
          </div>
        )}
        <h1 className={`font-display ${h1Size} tracking-wide neon-text-yellow mb-3 leading-none`}>
          {title}
        </h1>
        {subtitle && (
          <p className="text-ink-muted max-w-xl mx-auto text-sm sm:text-base leading-relaxed mb-2">
            {subtitle}
          </p>
        )}
        {meta && (
          <p className="font-mono text-xs tracking-widest mt-2" style={{ color: `${accent}80` }}>
            {meta}
          </p>
        )}
        {children && <div className="mt-5">{children}</div>}
      </div>
    </div>
  );
}
