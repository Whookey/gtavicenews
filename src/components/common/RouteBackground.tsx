'use client';

import { usePathname } from 'next/navigation';

// Detects route and renders an appropriate GTA-themed decorative background
export default function RouteBackground() {
  const pathname = usePathname();

  // Determine variant based on path segments
  const segments = pathname.split('/').filter(Boolean);
  const last = segments[segments.length - 1] ?? '';
  const second = segments[1] ?? '';

  let variant: string = 'default';

  if (['forum', 'foro'].includes(second) || ['forum', 'foro'].includes(last)) {
    variant = 'forum';
  } else if (['theories', 'teoriler', 'teorias', 'theorien'].some(s => pathname.includes(s))) {
    variant = 'conspiracy';
  } else if (['leaderboard', 'liderlik', 'clasificacion', 'bestenliste'].some(s => pathname.includes(s))) {
    variant = 'championship';
  } else if (['profile', 'profil', 'perfil'].some(s => pathname.includes(s))) {
    variant = 'profile';
  } else if (pathname.includes('/auth/')) {
    variant = 'nightclub';
  } else if (pathname.includes('/trailer')) {
    variant = 'cinematic';
  } else if (['news', 'haberler', 'noticias', 'nachrichten'].some(s => pathname.includes(`/${s}`))) {
    variant = 'newsroom';
  } else if (['guides', 'rehber', 'guia', 'leitfaden'].some(s => pathname.includes(`/${s}`))) {
    variant = 'mapgrid';
  }

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden" style={{ zIndex: -3 }} aria-hidden>
      {variant === 'forum' && <ForumBackground />}
      {variant === 'conspiracy' && <ConspiracyBackground />}
      {variant === 'championship' && <ChampionshipBackground />}
      {variant === 'profile' && <ProfileBackground />}
      {variant === 'nightclub' && <NightclubBackground />}
      {variant === 'cinematic' && <CinematicBackground />}
      {variant === 'newsroom' && <NewsroomBackground />}
      {variant === 'mapgrid' && <MapGridBackground />}
      {variant === 'default' && <DefaultBackground />}
    </div>
  );
}

/* ─── FORUM: Neon city grid + urban silhouette ───────────────────────── */
function ForumBackground() {
  return (
    <>
      {/* Base gradient: deep midnight cyan */}
      <div style={{
        position: 'absolute', inset: 0,
        background: 'linear-gradient(180deg, #030d14 0%, #061520 35%, #08131a 70%, #04090e 100%)',
      }} />
      {/* Cyan grid */}
      <div style={{
        position: 'absolute', inset: 0,
        backgroundImage: 'linear-gradient(rgba(93,242,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(93,242,255,0.04) 1px, transparent 1px)',
        backgroundSize: '60px 60px',
        maskImage: 'linear-gradient(180deg, transparent 0%, black 20%, black 80%, transparent 100%)',
      }} />
      {/* City block silhouettes — left */}
      <svg style={{ position: 'absolute', bottom: 0, left: 0, width: '45%', opacity: 0.18 }} viewBox="0 0 600 300" preserveAspectRatio="xMinYMax meet">
        <path d="M0,300 L0,200 L30,200 L30,160 L50,160 L50,140 L65,140 L65,120 L80,120 L80,100 L95,100 L95,80 L108,80 L108,60 L120,60 L120,80 L135,80 L135,55 L148,55 L148,45 L160,45 L160,55 L175,55 L175,80 L190,80 L190,100 L210,100 L210,120 L230,120 L230,140 L255,140 L255,160 L280,160 L280,180 L310,180 L310,160 L340,160 L340,140 L370,140 L370,120 L400,120 L400,100 L430,100 L430,80 L460,80 L460,60 L490,60 L490,80 L520,80 L520,100 L550,100 L550,150 L600,150 L600,300 Z"
          fill="#0a2030" />
        {/* Windows */}
        {[90,130,160,200,240,290,350,400,450,500].map((x, i) => (
          <g key={i} fill="#5df2ff" opacity="0.4">
            <rect x={x} y={70+(i%3)*18} width="5" height="7" rx="1"/>
            <rect x={x+12} y={85+(i%2)*14} width="5" height="7" rx="1"/>
          </g>
        ))}
      </svg>
      {/* City silhouettes — right */}
      <svg style={{ position: 'absolute', bottom: 0, right: 0, width: '45%', opacity: 0.18 }} viewBox="0 0 600 300" preserveAspectRatio="xMaxYMax meet">
        <path d="M600,300 L600,200 L570,200 L570,160 L550,160 L550,140 L535,140 L535,120 L520,120 L520,100 L505,100 L505,80 L492,80 L492,60 L480,60 L480,80 L465,80 L465,55 L452,55 L452,45 L440,45 L440,55 L425,55 L425,80 L410,80 L410,100 L390,100 L390,120 L370,120 L370,140 L345,140 L345,160 L320,160 L320,180 L290,180 L290,160 L260,160 L260,140 L230,140 L230,120 L200,120 L200,100 L170,100 L170,80 L140,80 L140,60 L110,60 L110,80 L80,80 L80,100 L50,100 L50,150 L0,150 L0,300 Z"
          fill="#0a2030" />
        {[80,130,180,240,290,350,410,460,510].map((x, i) => (
          <g key={i} fill="#ffd37a" opacity="0.35">
            <rect x={x} y={75+(i%3)*16} width="5" height="7" rx="1"/>
            <rect x={x+14} y={90+(i%2)*12} width="5" height="7" rx="1"/>
          </g>
        ))}
      </svg>
      {/* Cyan glow pools */}
      <div style={{ position:'absolute', top:'20%', left:'50%', transform:'translateX(-50%)', width:'900px', height:'200px', background:'radial-gradient(ellipse, rgba(93,242,255,0.06) 0%, transparent 70%)', filter:'blur(24px)' }} />
      {/* Horizontal neon lines */}
      {[30, 55, 75].map(pct => (
        <div key={pct} style={{ position:'absolute', top:`${pct}%`, left:0, right:0, height:'1px', background:'linear-gradient(90deg, transparent 0%, rgba(93,242,255,0.08) 30%, rgba(93,242,255,0.12) 50%, rgba(93,242,255,0.08) 70%, transparent 100%)' }} />
      ))}
    </>
  );
}

/* ─── CONSPIRACY: Theory Hub — cork board, red string, night ─────────── */
function ConspiracyBackground() {
  return (
    <>
      <div style={{ position:'absolute', inset:0, background:'linear-gradient(180deg, #050308 0%, #0a0510 40%, #080312 70%, #04090e 100%)' }} />
      {/* Cork texture dots */}
      <div style={{ position:'absolute', inset:0, backgroundImage:'radial-gradient(circle, rgba(180,130,80,0.04) 1px, transparent 1px)', backgroundSize:'28px 28px', opacity:0.8 }} />
      {/* Connection lines */}
      <svg style={{ position:'absolute', inset:0, width:'100%', height:'100%', opacity:0.07 }}>
        <defs>
          <filter id="glow-conspiracy">
            <feGaussianBlur stdDeviation="3" result="b"/>
            <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
        </defs>
        {/* Red string lines */}
        <line x1="10%" y1="25%" x2="35%" y2="55%" stroke="#ff4444" strokeWidth="1" filter="url(#glow-conspiracy)"/>
        <line x1="35%" y1="55%" x2="60%" y2="30%" stroke="#ff4444" strokeWidth="1" filter="url(#glow-conspiracy)"/>
        <line x1="60%" y1="30%" x2="85%" y2="60%" stroke="#ff4444" strokeWidth="1" filter="url(#glow-conspiracy)"/>
        <line x1="20%" y1="70%" x2="50%" y2="40%" stroke="#ffd37a" strokeWidth="0.8" filter="url(#glow-conspiracy)"/>
        <line x1="50%" y1="40%" x2="75%" y2="75%" stroke="#ffd37a" strokeWidth="0.8" filter="url(#glow-conspiracy)"/>
        <line x1="5%"  y1="50%" x2="25%" y2="20%" stroke="#ff4444" strokeWidth="0.6"/>
        <line x1="70%" y1="20%" x2="95%" y2="50%" stroke="#ff4444" strokeWidth="0.6"/>
        {/* Push pins */}
        {[[10,25],[35,55],[60,30],[85,60],[20,70],[50,40],[75,75]].map(([x,y], i) => (
          <circle key={i} cx={`${x}%`} cy={`${y}%`} r="4" fill={i%2===0 ? '#ff4444' : '#ffd37a'} opacity="0.6" filter="url(#glow-conspiracy)"/>
        ))}
      </svg>
      {/* Question mark watermarks */}
      {['15%:20%','70%:65%','40%:80%','85%:25%'].map((pos, i) => {
        const [left, top] = pos.split(':');
        return (
          <div key={i} style={{ position:'absolute', left, top, fontSize:'200px', color:'rgba(255,211,122,0.025)', fontFamily:'Impact', lineHeight:1, transform:'rotate(-15deg)', userSelect:'none' }}>?</div>
        );
      })}
      {/* Yellow glow — center */}
      <div style={{ position:'absolute', top:'30%', left:'50%', transform:'translateX(-50%)', width:'600px', height:'400px', background:'radial-gradient(ellipse, rgba(255,68,68,0.05) 0%, transparent 70%)', filter:'blur(30px)' }} />
      {/* Magnifier outline */}
      <svg style={{ position:'absolute', bottom:'5%', right:'3%', width:'180px', height:'180px', opacity:0.04 }} viewBox="0 0 100 100">
        <circle cx="40" cy="40" r="28" stroke="#ffd37a" strokeWidth="4" fill="none"/>
        <line x1="62" y1="62" x2="90" y2="90" stroke="#ffd37a" strokeWidth="6" strokeLinecap="round"/>
      </svg>
    </>
  );
}

/* ─── CHAMPIONSHIP: Leaderboard — gold podium, stadium lights ─────────── */
function ChampionshipBackground() {
  return (
    <>
      <div style={{ position:'absolute', inset:0, background:'linear-gradient(180deg, #060400 0%, #0d0900 30%, #100d00 55%, #08131a 100%)' }} />
      {/* Gold radial burst from top */}
      <div style={{ position:'absolute', top:0, left:'50%', transform:'translateX(-50%)', width:'1200px', height:'500px', background:'radial-gradient(ellipse at 50% 0%, rgba(255,211,122,0.12) 0%, rgba(255,125,50,0.06) 40%, transparent 70%)' }} />
      {/* Stadium light rays */}
      <svg style={{ position:'absolute', top:0, left:0, width:'100%', height:'60%', opacity:0.06 }}>
        {[-40,-20,0,20,40].map((angle, i) => (
          <line key={i}
            x1="50%" y1="0%"
            x2={`${50 + angle * 1.5}%`} y2="100%"
            stroke="#ffd37a" strokeWidth="60"
            style={{ mixBlendMode:'screen' }}
          />
        ))}
      </svg>
      {/* Trophy silhouette */}
      <svg style={{ position:'absolute', bottom:'5%', left:'50%', transform:'translateX(-50%)', width:'300px', height:'300px', opacity:0.04 }} viewBox="0 0 100 100">
        <path d="M35,80 L35,70 L30,70 L28,80 L72,80 L70,70 L65,70 L65,80 Z" fill="#ffd37a"/>
        <path d="M35,70 Q35,50 50,45 Q65,50 65,70 Z" fill="#ffd37a"/>
        <path d="M35,45 L20,45 Q15,30 25,25 L35,30 Z" fill="#ffd37a"/>
        <path d="M65,45 L80,45 Q85,30 75,25 L65,30 Z" fill="#ffd37a"/>
        <rect x="43" y="25" width="14" height="20" fill="#ffd37a"/>
        <path d="M25,20 Q50,10 75,20 Q60,5 40,5 Z" fill="#ffd37a"/>
        <circle cx="50" cy="15" r="8" fill="#ffd37a"/>
      </svg>
      {/* Bokeh gold particles */}
      {[...Array(20)].map((_, i) => (
        <div key={i} style={{
          position:'absolute',
          left:`${(i*37+11)%100}%`,
          top:`${(i*53+7)%80}%`,
          width: i%3===0 ? '6px' : '3px',
          height: i%3===0 ? '6px' : '3px',
          borderRadius:'50%',
          background: i%2===0 ? 'rgba(255,211,122,0.3)' : 'rgba(255,125,50,0.25)',
          boxShadow: i%3===0 ? '0 0 8px rgba(255,211,122,0.4)' : 'none',
          animation: `livePulse ${2+i%3}s ease-in-out infinite`,
          animationDelay: `${i*0.3}s`,
        }} />
      ))}
      {/* Horizontal light bands */}
      {[40,60,80].map(pct => (
        <div key={pct} style={{ position:'absolute', top:`${pct}%`, left:0, right:0, height:'1px', background:'linear-gradient(90deg, transparent 0%, rgba(255,211,122,0.08) 30%, rgba(255,211,122,0.14) 50%, rgba(255,211,122,0.08) 70%, transparent 100%)' }}/>
      ))}
    </>
  );
}

/* ─── PROFILE: Sunset over Vice City ocean ────────────────────────────── */
function ProfileBackground() {
  return (
    <>
      <div style={{ position:'absolute', inset:0, background:'linear-gradient(180deg, #04080f 0%, #08101a 30%, #0c1520 55%, #08131a 100%)' }} />
      {/* Sunset horizon glow */}
      <div style={{ position:'absolute', top:'35%', left:'50%', transform:'translateX(-50%)', width:'1400px', height:'300px', background:'radial-gradient(ellipse at 50% 100%, rgba(255,125,102,0.14) 0%, rgba(255,80,40,0.07) 40%, transparent 70%)', filter:'blur(30px)' }} />
      {/* Ocean shimmer */}
      <div style={{ position:'absolute', bottom:0, left:0, right:0, height:'35%', background:'linear-gradient(180deg, transparent 0%, rgba(93,242,255,0.04) 40%, rgba(5,18,32,0.6) 100%)' }} />
      {/* Horizon line */}
      <div style={{ position:'absolute', top:'58%', left:0, right:0, height:'1px', background:'linear-gradient(90deg, transparent 0%, rgba(255,125,102,0.25) 25%, rgba(255,211,122,0.3) 50%, rgba(255,125,102,0.25) 75%, transparent 100%)' }} />
      {/* Palm tree silhouettes */}
      <svg style={{ position:'absolute', bottom:0, left:0, width:'25%', opacity:0.15 }} viewBox="0 0 200 280" preserveAspectRatio="xMinYMax meet">
        {[{x:40,h:160},{x:90,h:200},{x:140,h:150}].map(({x,h}, i) => (
          <g key={i}>
            <path d={`M${x},280 Q${x+4},${280-h*0.4} ${x+6},${280-h}`} stroke="#0d2818" strokeWidth="4" fill="none" strokeLinecap="round"/>
            <g transform={`translate(${x+6},${280-h})`} fill="#0d2818">
              <path d="M0,0 Q-22,-8 -30,-5 Q-18,-2 0,0Z"/>
              <path d="M0,0 Q-16,-16 -20,-26 Q-8,-12 0,0Z"/>
              <path d="M0,0 Q-6,-22 -4,-33 Q2,-18 0,0Z"/>
              <path d="M0,0 Q8,-22 10,-33 Q12,-18 0,0Z"/>
              <path d="M0,0 Q18,-14 22,-24 Q10,-10 0,0Z"/>
              <path d="M0,0 Q22,-6 28,-3 Q18,0 0,0Z"/>
            </g>
          </g>
        ))}
      </svg>
      <svg style={{ position:'absolute', bottom:0, right:0, width:'20%', opacity:0.12 }} viewBox="0 0 200 280" preserveAspectRatio="xMaxYMax meet">
        {[{x:60,h:180},{x:110,h:140}].map(({x,h}, i) => (
          <g key={i}>
            <path d={`M${x},280 Q${x-3},${280-h*0.4} ${x-5},${280-h}`} stroke="#0d2818" strokeWidth="4" fill="none" strokeLinecap="round"/>
            <g transform={`translate(${x-5},${280-h})`} fill="#0d2818">
              <path d="M0,0 Q-20,-7 -28,-4 Q-16,-1 0,0Z"/>
              <path d="M0,0 Q-14,-14 -18,-24 Q-6,-10 0,0Z"/>
              <path d="M0,0 Q6,-20 8,-30 Q10,-16 0,0Z"/>
              <path d="M0,0 Q20,-6 26,-2 Q16,1 0,0Z"/>
            </g>
          </g>
        ))}
      </svg>
      {/* Stars */}
      {[...Array(25)].map((_, i) => (
        <div key={i} style={{ position:'absolute', width:'1.5px', height:'1.5px', borderRadius:'50%', background:'white', top:`${(i*31+7)%45}%`, left:`${(i*53+11)%100}%`, opacity: 0.07+(i%4)*0.05 }} />
      ))}
    </>
  );
}

/* ─── NIGHTCLUB: Auth pages — neon club entrance ──────────────────────── */
function NightclubBackground() {
  return (
    <>
      <div style={{ position:'absolute', inset:0, background:'linear-gradient(180deg, #020006 0%, #080010 35%, #0a0015 60%, #04090e 100%)' }} />
      {/* Beam lights from top */}
      <svg style={{ position:'absolute', top:0, left:'50%', transform:'translateX(-50%)', width:'800px', height:'70%', opacity:0.08 }}>
        {[
          {x:'35%', color:'#ff7d66', w:80},
          {x:'50%', color:'#a855f7', w:100},
          {x:'65%', color:'#5df2ff', w:80},
        ].map((beam, i) => (
          <polygon key={i}
            points={`${beam.x},0% ${parseInt(beam.x)-beam.w/10}px,100% ${parseInt(beam.x)+beam.w/10}px,100%`}
            fill={beam.color}
            style={{ mixBlendMode:'screen' }}
          />
        ))}
      </svg>
      {/* Purple-pink atmosphere */}
      <div style={{ position:'absolute', top:'20%', left:'30%', width:'400px', height:'400px', background:'radial-gradient(circle, rgba(168,85,247,0.08) 0%, transparent 70%)', filter:'blur(40px)' }}/>
      <div style={{ position:'absolute', top:'20%', right:'25%', width:'350px', height:'350px', background:'radial-gradient(circle, rgba(255,125,102,0.08) 0%, transparent 70%)', filter:'blur(40px)' }}/>
      {/* Neon floor reflections */}
      <div style={{ position:'absolute', bottom:0, left:0, right:0, height:'40%', background:'linear-gradient(180deg, transparent 0%, rgba(168,85,247,0.04) 50%, rgba(93,242,255,0.05) 100%)' }}/>
      {/* Floor tiles */}
      <div style={{ position:'absolute', bottom:0, left:0, right:0, height:'30%', backgroundImage:'linear-gradient(rgba(168,85,247,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(93,242,255,0.04) 1px, transparent 1px)', backgroundSize:'40px 40px', maskImage:'linear-gradient(to top, black 0%, transparent 100%)' }}/>
      {/* VIP sign */}
      <div style={{ position:'absolute', top:'15%', left:'50%', transform:'translateX(-50%)', fontSize:'120px', fontFamily:'Impact', color:'rgba(168,85,247,0.05)', whiteSpace:'nowrap', letterSpacing:'0.2em', userSelect:'none' }}>VIP</div>
      {/* Subtle strobe effect */}
      {[...Array(8)].map((_,i) => (
        <div key={i} style={{ position:'absolute', left:`${i*14}%`, top:0, width:'1px', height:'100%', background:`linear-gradient(180deg, transparent 0%, rgba(${i%2?'168,85,247':'93,242,255'},0.04) 40%, transparent 100%)` }}/>
      ))}
    </>
  );
}

/* ─── CINEMATIC: Trailer Analyzer — film grain, spotlight ─────────────── */
function CinematicBackground() {
  return (
    <>
      <div style={{ position:'absolute', inset:0, background:'linear-gradient(180deg, #000000 0%, #050505 20%, #030810 60%, #04090e 100%)' }} />
      {/* Film strip borders */}
      <div style={{ position:'absolute', top:0, left:0, bottom:0, width:'50px', background:'#000', borderRight:'2px solid rgba(255,255,255,0.06)' }}>
        {[...Array(30)].map((_,i) => (
          <div key={i} style={{ position:'absolute', top:`${i*3.5}%`, left:'10px', width:'30px', height:'24px', border:'2px solid rgba(255,255,255,0.08)', borderRadius:'3px' }}/>
        ))}
      </div>
      <div style={{ position:'absolute', top:0, right:0, bottom:0, width:'50px', background:'#000', borderLeft:'2px solid rgba(255,255,255,0.06)' }}>
        {[...Array(30)].map((_,i) => (
          <div key={i} style={{ position:'absolute', top:`${i*3.5}%`, right:'10px', width:'30px', height:'24px', border:'2px solid rgba(255,255,255,0.08)', borderRadius:'3px' }}/>
        ))}
      </div>
      {/* Center spotlight */}
      <div style={{ position:'absolute', top:'10%', left:'50%', transform:'translateX(-50%)', width:'800px', height:'600px', background:'radial-gradient(ellipse at 50% 0%, rgba(255,255,255,0.06) 0%, transparent 65%)' }}/>
      {/* Film scan lines */}
      <div style={{ position:'absolute', inset:0, background:'repeating-linear-gradient(0deg, rgba(0,0,0,0) 0px, rgba(0,0,0,0) 2px, rgba(255,255,255,0.012) 3px, rgba(0,0,0,0) 4px)' }}/>
      {/* Vignette */}
      <div style={{ position:'absolute', inset:0, background:'radial-gradient(ellipse at center, transparent 40%, rgba(0,0,0,0.7) 100%)' }}/>
      {/* Red recording dot */}
      <div style={{ position:'absolute', top:'80px', left:'70px', width:'12px', height:'12px', borderRadius:'50%', background:'#ff2222', boxShadow:'0 0 12px rgba(255,34,34,0.8)', animation:'livePulse 1.6s ease-in-out infinite' }}/>
    </>
  );
}

/* ─── NEWSROOM: News pages — breaking news energy ──────────────────────── */
function NewsroomBackground() {
  return (
    <>
      <div style={{ position:'absolute', inset:0, background:'linear-gradient(180deg, #0d0004 0%, #120008 30%, #0a000e 60%, #04090e 100%)' }} />
      {/* Red alert glow */}
      <div style={{ position:'absolute', top:0, left:'50%', transform:'translateX(-50%)', width:'1000px', height:'400px', background:'radial-gradient(ellipse at 50% 0%, rgba(255,30,60,0.1) 0%, rgba(255,80,102,0.05) 40%, transparent 70%)', filter:'blur(20px)' }}/>
      {/* Static noise lines */}
      {[...Array(6)].map((_,i) => (
        <div key={i} style={{ position:'absolute', left:0, right:0, top:`${15+i*14}%`, height:'1px', background:`linear-gradient(90deg, transparent 0%, rgba(255,30,60,${0.04+i*0.01}) 20%, rgba(255,80,102,0.08) 50%, rgba(255,30,60,${0.04+i*0.01}) 80%, transparent 100%)` }}/>
      ))}
      {/* Breaking text watermark */}
      <div style={{ position:'absolute', top:'10%', left:'50%', transform:'translateX(-50%)', fontSize:'160px', fontFamily:'Impact', letterSpacing:'0.05em', color:'rgba(255,30,60,0.04)', whiteSpace:'nowrap', userSelect:'none' }}>BREAKING</div>
      {/* Broadcast camera icon */}
      <svg style={{ position:'absolute', bottom:'8%', right:'5%', width:'120px', opacity:0.05 }} viewBox="0 0 100 70">
        <rect x="5" y="15" width="55" height="40" rx="5" fill="#ff2244"/>
        <polygon points="65,20 95,10 95,60 65,50" fill="#ff2244"/>
        <circle cx="32" cy="35" r="12" fill="none" stroke="#fff" strokeWidth="3"/>
        <circle cx="32" cy="35" r="5" fill="#fff"/>
      </svg>
      {/* Ticker line */}
      <div style={{ position:'absolute', bottom:'12%', left:0, right:0, height:'2px', background:'linear-gradient(90deg, transparent 0%, rgba(255,30,60,0.15) 20%, rgba(255,80,102,0.25) 50%, rgba(255,30,60,0.15) 80%, transparent 100%)' }}/>
    </>
  );
}

/* ─── MAP GRID: Guides — GTA map overhead style ────────────────────────── */
function MapGridBackground() {
  return (
    <>
      <div style={{ position:'absolute', inset:0, background:'linear-gradient(180deg, #030a05 0%, #040e08 30%, #06120a 55%, #04090e 100%)' }} />
      {/* Map grid */}
      <div style={{ position:'absolute', inset:0, backgroundImage:'linear-gradient(rgba(34,197,94,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(34,197,94,0.05) 1px, transparent 1px)', backgroundSize:'80px 80px' }}/>
      {/* Compass rose */}
      <svg style={{ position:'absolute', top:'15%', right:'8%', width:'180px', height:'180px', opacity:0.05 }} viewBox="0 0 100 100">
        <circle cx="50" cy="50" r="48" fill="none" stroke="#22c55e" strokeWidth="1"/>
        <circle cx="50" cy="50" r="35" fill="none" stroke="#22c55e" strokeWidth="0.5"/>
        <circle cx="50" cy="50" r="20" fill="none" stroke="#22c55e" strokeWidth="0.5"/>
        <polygon points="50,4 54,48 50,52 46,48" fill="#ffd37a"/>
        <polygon points="50,96 54,52 50,48 46,52" fill="#22c55e"/>
        <polygon points="4,50 48,46 52,50 48,54" fill="#22c55e"/>
        <polygon points="96,50 52,46 48,50 52,54" fill="#22c55e"/>
        <text x="50" y="18" textAnchor="middle" fill="#ffd37a" fontSize="8" fontFamily="monospace">N</text>
      </svg>
      {/* Road lines */}
      <svg style={{ position:'absolute', bottom:'10%', left:'5%', width:'40%', opacity:0.06 }} viewBox="0 0 400 200">
        <line x1="0" y1="100" x2="400" y2="100" stroke="#22c55e" strokeWidth="3"/>
        <line x1="0" y1="80" x2="400" y2="80" stroke="#22c55e" strokeWidth="1"/>
        <line x1="0" y1="120" x2="400" y2="120" stroke="#22c55e" strokeWidth="1"/>
        <line x1="200" y1="0" x2="200" y2="200" stroke="#22c55e" strokeWidth="2"/>
        <line x1="100" y1="0" x2="100" y2="200" stroke="#22c55e" strokeWidth="0.5"/>
        <line x1="300" y1="0" x2="300" y2="200" stroke="#22c55e" strokeWidth="0.5"/>
        {[0,40,80,120,160,200,240,280,320,360].map(x => (
          <rect key={x} x={x+10} y="94" width="20" height="12" rx="2" fill="#ffd37a" opacity="0.4"/>
        ))}
      </svg>
      {/* GPS pin */}
      <svg style={{ position:'absolute', top:'30%', left:'20%', width:'40px', opacity:0.06 }} viewBox="0 0 40 50">
        <path d="M20,0 C9,0 0,9 0,20 C0,35 20,50 20,50 C20,50 40,35 40,20 C40,9 31,0 20,0 Z" fill="#22c55e"/>
        <circle cx="20" cy="20" r="8" fill="#04090e"/>
      </svg>
      {/* Green glow center */}
      <div style={{ position:'absolute', top:'40%', left:'50%', transform:'translateX(-50%)', width:'600px', height:'200px', background:'radial-gradient(ellipse, rgba(34,197,94,0.05) 0%, transparent 70%)', filter:'blur(20px)' }}/>
    </>
  );
}

/* ─── DEFAULT: Generic GTA dark urban ──────────────────────────────────── */
function DefaultBackground() {
  return (
    <>
      <div style={{ position:'absolute', inset:0, background:'linear-gradient(180deg, #030810 0%, #06101a 40%, #08131a 70%, #04090e 100%)' }} />
      <div style={{ position:'absolute', inset:0, backgroundImage:'linear-gradient(rgba(93,242,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,125,102,0.025) 1px, transparent 1px)', backgroundSize:'72px 72px', maskImage:'radial-gradient(ellipse at center, black 30%, transparent 80%)' }}/>
    </>
  );
}
