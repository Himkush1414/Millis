/** Worlds for levels 18–34. */
import { Circle, G, Path, Rect } from 'react-native-svg';
import { B, box, disc, Gear, Hills, L, noise, Peaks, R, Rings, Skyline, Specks, Sun, T, Tiles } from './draw';
import type { Scene } from './types';

export const scenesB: Record<string, Scene> = {
  // A graveyard under a big moon.
  'ghost-tracking': {
    sky: ['#332A66', '#4B3A7E'],
    Art: () => (
      <>
        <Sun x={690} y={190} r={130} fill="#8F7FC8" halo="#C9B8FF" />
        <Specks n={70} y1={500} fill="#8778C4" r={2} />
        <Hills y={1180} amp={50} fill="#2A2258" shift={4} />
        <Path d="M40 1240v-110a44 44 0 0 1 88 0v110zM760 1230v-90a40 40 0 0 1 80 0v90zM-260 1240v-120a44 44 0 0 1 88 0v120zM1080 1240v-120a44 44 0 0 1 88 0v120z" fill="#6B5CA6" />
        <Path d="M620 1220v-140m-36 44h72M240 1230v-100m-30 34h60" stroke="#6B5CA6" strokeWidth={18} strokeLinecap="round" />
        <Hills y={1260} amp={24} step={300} fill="#1E1944" shift={1} />
        <Path d="M-90 1260C-60 900-130 700-40 420M-60 760C40 700 60 640 60 560M-70 620C-150 560-190 520-190 440" stroke="#1E1944" strokeWidth={34} strokeLinecap="round" fill="none" />
      </>
    ),
  },
  // The starting grid.
  'lights-out': {
    sky: ['#3C4A63', '#2D3850'],
    Art: () => (
      <>
        <Path d={Array.from({ length: 22 }, (_, i) => box(L + i * 200, 200 + noise(i, 3) * 60, 196, 200)).join('')} fill="#52617F" />
        <Path d={Array.from({ length: 200 }, (_, i) => disc(L + 20 + i * 21.6, 268 + (i % 3) * 18, 6)).join('')} fill="#7C8BAA" />
        <Rect x={L} y={326} width={R - L} height={B} fill="#3F6B52" />
        <Path d={`M330 330H570L1500 ${B}H-600Z`} fill="#232C40" />
        <Path d={`M330 330L-600 ${B}h-150L304 330zM570 330L1500 ${B}h150L596 330z`} fill="#C93A4C" />
        <Path d={Array.from({ length: 9 }, (_, i) => { const y = 380 + i * i * 26; const y2 = y + 14 + i * 7; const at = (v: number) => 330 - (930 * (v - 330)) / (B - 330); return `M${at(y)} ${y}L${at(y2)} ${y2}h${-26 - i * 9}L${at(y) - 26 - i * 8} ${y}z M${900 - at(y)} ${y}L${900 - at(y2)} ${y2}h${26 + i * 9}L${900 - at(y) + 26 + i * 8} ${y}z`; }).join('')} fill="#F1E9E4" opacity={0.85} />
        <Path d="M330 860h110v14H330zM460 990h150v18H460zM250 1160h170v22H250z" fill="#8C97AE" />
      </>
    ),
  },
  // A crystal cave, floor and ceiling.
  'gravity-flip': {
    sky: ['#7E3370', '#94407A'],
    Art: () => (
      <>
        <Specks n={60} y0={420} y1={980} fill="#A24E88" r={6} vary={10} />
        <Peaks y={600} h={150} step={330} fill="#863872" shift={9} flip />
        <Peaks y={860} h={170} step={300} fill="#863872" shift={3} />
        <Rect x={L} y={T} width={R - L} height={374 - T} fill="#421A4C" />
        <Rect x={L} y={1026} width={R - L} height={B} fill="#421A4C" />
        <Peaks y={150} h={90} step={210} fill="#54245E" shift={2} flip />
        <Peaks y={1250} h={90} step={230} fill="#54245E" shift={5} />
        <Path d="M60 1420l70-190 50 90 40-60 60 160zM690 1430l40-120 60 40 50-120 60 200zM250 -40l50 150 60-150zM650 -60l60 190 70-190z" fill="#C864AE" opacity={0.75} />
      </>
    ),
  },
  // Canyon layers that answer back.
  'echo-rhythm': {
    sky: ['#7B4BC0', '#C06A9C'],
    Art: () => (
      <>
        <Sun x={450} y={330} r={110} fill="#E8A3C0" />
        {['#8A4DB0', '#74409E', '#5E338A', '#482674', '#341B5C'].map((c, i) => (
          <G key={c}>
            <Path d={`M${L} ${T}H${-120 + i * -70}C${40 - i * 60} ${200 + i * 60} ${-70 - i * 40} ${520 + i * 60} ${60 - i * 60} ${760 + i * 90}L${220 - i * 40} ${1000 + i * 100}V${B}H${L}Z`} fill={c} />
            <Path d={`M${R} ${T}H${1020 + i * 70}C${860 + i * 60} ${240 + i * 60} ${970 + i * 40} ${500 + i * 60} ${840 + i * 60} ${780 + i * 90}L${680 + i * 40} ${1010 + i * 100}V${B}H${R}Z`} fill={c} />
            <Hills y={1010 + i * 90} amp={20} fill={c} shift={i} />
          </G>
        ))}
      </>
    ),
  },
  // A steel bench with hazard tape.
  'wire-defuse': {
    sky: ['#3B4A46', '#2E3B3A'],
    Art: () => (
      <>
        <Tiles w={300} h={300} gap={10} fill="#42534E" />
        <Path d={Array.from({ length: 12 }, (_, r) => Array.from({ length: 15 }, (_, c) => disc(L + c * 300 + 34, T + r * 300 + 34, 9)).join('')).join('')} fill="#2A3634" />
        <Rect x={L} y={20} width={R - L} height={90} fill="#E8B62C" />
        <Path d={Array.from({ length: 36 }, (_, i) => `M${L + i * 120} 110l60-90h60l-60 90z`).join('')} fill="#23292A" />
        <Rect x={L} y={1310} width={R - L} height={90} fill="#E8B62C" />
        <Path d={Array.from({ length: 36 }, (_, i) => `M${L + i * 120} 1400l60-90h60l-60 90z`).join('')} fill="#23292A" />
      </>
    ),
  },
  // Inside a reactor: field lines.
  'magnet-core': {
    sky: ['#262A78', '#3A2C8E'],
    Art: () => (
      <>
        <Path d={[220, 380, 560, 760, 980].map((r) => `M450 ${720 - r * 0.2}C${450 - r * 1.7} ${720 - r * 1.5} ${450 - r * 1.7} ${720 + r * 1.5} 450 ${720 + r * 0.2}M450 ${720 - r * 0.2}C${450 + r * 1.7} ${720 - r * 1.5} ${450 + r * 1.7} ${720 + r * 1.5} 450 ${720 + r * 0.2}`).join('')} stroke="#4A46B4" strokeWidth={12} fill="none" />
        <Circle cx={450} cy={720} r={200} fill="#3E3CA6" />
        <Path d={box(300, T, 300, 180 - T)} fill="#D0425E" />
        <Path d={box(300, 1290, 300, B)} fill="#3F7ED0" />
        <Path d={box(300, 110, 300, 70) + box(300, 1290, 300, 70)} fill="#DDE4F6" />
      </>
    ),
  },
  // A geode.
  'shape-shift': {
    sky: ['#6B3C9E', '#8F4AAE'],
    Art: () => (
      <>
        <Path d={Array.from({ length: 26 }, (_, i) => { const a = (i / 26) * Math.PI * 2; const w = 0.13; const r = 640 + noise(i, 3) * 260; const p = (q: number, rr: number) => `${450 + Math.cos(q) * rr * 0.86} ${740 + Math.sin(q) * rr * 1.15}`; return `M${p(a, r)}L${p(a - w, r + 160)}L${p(a - w, 3200)}L${p(a + w, 3200)}L${p(a + w, r + 160)}Z`; }).join('')} fill="#57308A" />
        <Path d={Array.from({ length: 26 }, (_, i) => { const a = ((i + 0.5) / 26) * Math.PI * 2; const w = 0.1; const r = 780 + noise(i, 7) * 240; const p = (q: number, rr: number) => `${450 + Math.cos(q) * rr * 0.86} ${740 + Math.sin(q) * rr * 1.15}`; return `M${p(a, r)}L${p(a - w, r + 160)}L${p(a - w, 3200)}L${p(a + w, 3200)}L${p(a + w, r + 160)}Z`; }).join('')} fill="#B46CD0" opacity={0.55} />
        <Circle cx={450} cy={760} r={290} fill="#A157BC" opacity={0.6} />
      </>
    ),
  },
  // Open sea off a beach.
  'sand-tower': {
    sky: ['#1583B8', '#0F6AA6'],
    Art: () => (
      <>
        <Path d="M-60 260q50-34 100 0t100 0 100 0M560 420q50-34 100 0t100 0 100 0M20 720q50-34 100 0t100 0M620 900q50-34 100 0t100 0 100 0M200 1050q50-34 100 0t100 0" stroke="#3FA3D0" strokeWidth={10} fill="none" strokeLinecap="round" />
        <Hills y={1230} amp={30} fill="#5CC0D6" shift={3} />
        <Hills y={1275} amp={30} fill="#D9F1EE" shift={3} />
        <Hills y={1310} amp={30} fill="#F0D79A" shift={3} />
        <Path d="M40 1330h120l-18 110H58z" fill="#E8574A" />
        <Path d="M36 1318h128v26H36z" fill="#FF8A72" />
        <Path d="M46 1318a54 60 0 0 1 108 0" stroke="#FFF1D6" strokeWidth={10} fill="none" />
      </>
    ),
  },
  // An orchard at night, full of fireflies.
  'orb-catcher': {
    sky: ['#1F4B57', '#2F7050'],
    Art: () => (
      <>
        <Sun x={150} y={190} r={80} fill="#C9E8A8" />
        <Hills y={1010} amp={50} fill="#245F4C" shift={2} />
        <Path d={`${disc(-60, 640, 230)}${disc(-220, 500, 200)}${disc(60, 460, 170)}${disc(960, 600, 230)}${disc(1130, 480, 210)}${disc(850, 420, 160)}`} fill="#1B4F42" />
        <Path d="M-90 1240L-60 640M960 1240L970 640" stroke="#163E3A" strokeWidth={56} strokeLinecap="round" />
        <Path d={disc(-10, 520, 22) + disc(70, 400, 22) + disc(30, 690, 22) + disc(850, 470, 22) + disc(930, 330, 22) + disc(900, 700, 22)} fill="#F07A5A" />
        <Hills y={1230} amp={26} step={280} fill="#174738" shift={6} />
        <Specks n={40} y0={200} y1={1000} fill="#E9FF9A" r={4} vary={4} seed={8} />
      </>
    ),
  },
  // Crossroads at sunset.
  'arrow-clash': {
    sky: ['#B83A7C', '#F07A5A'],
    Art: () => (
      <>
        <Sun x={450} y={860} r={210} fill="#FFC27A" />
        <Peaks y={960} h={190} step={340} fill="#A03A78" shift={4} />
        <Rect x={L} y={960} width={R - L} height={B} fill="#7E2C68" />
        <Path d={`M420 960H480L1500 ${B}H-600Z`} fill="#5A1F54" />
        <Path d="M444 1000h12l6 60h-24zM434 1120h32l10 100h-52zM418 1290h64l16 160h-96z" fill="#F6B08A" />
      </>
    ),
  },
  // An apartment block at night: the cells are its windows.
  'pattern-flash': {
    sky: ['#233A7A', '#34549C'],
    Art: () => (
      <>
        <Specks n={80} y1={320} fill="#86A2E6" r={2} />
        <Skyline y={1300} h={760} fill="#2B4688" lit="#46659F" seed={7} w={190} />
        <Rect x={50} y={290} width={800} height={B} fill="#1C2E66" />
        <Rect x={20} y={262} width={860} height={36} rx={10} fill="#3F5FAE" />
        <Path d="M160 262v-90h110v90zM620 262v-60h70v60zM720 262V90" fill="#1C2E66" stroke="#1C2E66" strokeWidth={8} />
        <Rect x={390} y={1180} width={120} height={400} rx={14} fill="#3F5FAE" />
        <Rect x={L} y={1390} width={R - L} height={B} fill="#142350" />
      </>
    ),
  },
  // The rings of a gas giant.
  'gap-hop': {
    sky: ['#7C3A2E', '#A6512E'],
    Art: () => (
      <>
        <Specks n={90} fill="#D08A5A" r={3} vary={3} />
        <Circle cx={450} cy={760} r={470} fill="#8E4430" />
        <Path d="M-10 670q460 90 920 0M-10 860q460 90 920 0" stroke="#9E5236" strokeWidth={46} fill="none" />
        <Path d="M-420 1190C-160 1330 1060 480 1300 330" stroke="#E2A05E" strokeWidth={18} fill="none" opacity={0.45} />
        <Circle cx={820} cy={150} r={56} fill="#E2A05E" />
      </>
    ),
  },
  // A volcano about to go.
  // The summit: Zenith's own terrace, under a moon as big as the crown deserves.
  'zeniths-trial': {
    sky: ['#24145E', '#6B3AA0'],
    Art: () => (
      <>
        <Sun x={450} y={640} r={330} fill="#8E5CC4" halo="#C9A0F0" />
        <Specks n={44} y0={60} y1={620} x0={-500} x1={1400} fill="#FFE9B0" r={4} vary={4} seed={30} />
        <Path d="M-400 1010L-120 640L40 860L150 740L300 1010ZM600 1010L760 700L880 880L1060 620L1300 1010Z" fill="#4A2A86" />
        <Path d="M-120 640L-176 714L-116 700L-74 742L-40 750ZM1060 620L998 710L1050 694L1100 730L1134 740Z" fill="#B79AE8" />
        <Path d={box(-700, 960, 2300, 60)} fill="#F3C65A" />
        <Path d={box(-700, 1006, 2300, 900)} fill="#331A6B" />
        <Path d={box(-700, 1120, 2300, 14) + box(-700, 1270, 2300, 14)} fill="#472A8A" />
        <Path d={box(90, 1020, 14, 100) + box(796, 1020, 14, 100) + box(440, 1134, 14, 136) + box(-60, 1134, 14, 136) + box(946, 1134, 14, 136)} fill="#472A8A" />
      </>
    ),
  },
  // Two cities, one sky each.
  'dual-lanes': {
    sky: ['#24408E', '#24408E'],
    Art: () => (
      <>
        <Rect x={450} y={T} width={R} height={B - T} fill="#7E2A78" />
        <Path d={Array.from({ length: 15 }, (_, i) => box(100, T + i * 240, 250, 8)).join('')} fill="#2F50A8" />
        <Path d={Array.from({ length: 15 }, (_, i) => box(550, T + i * 240 + 120, 250, 8)).join('')} fill="#963A90" />
        <Path d={Array.from({ length: 28 }, (_, i) => box(219, T + i * 120, 12, 60)).join('')} fill="#3D62C2" />
        <Path d={Array.from({ length: 28 }, (_, i) => box(669, T + i * 120, 12, 60)).join('')} fill="#B04CA8" />
        <Path d={Array.from({ length: 30 }, (_, i) => box(L - 0, T + i * 110, 1640, 60)).join('')} fill="#1D3678" />
        <Path d={Array.from({ length: 30 }, (_, i) => box(960, T + i * 110, 1700, 60)).join('')} fill="#6A2068" />
      </>
    ),
  },
  // Clockwork.
  'clock-stop': {
    sky: ['#14665C', '#0F5450'],
    Art: () => (
      <>
        <Gear x={40} y={160} r={210} fill="#1C7A6C" bg="#14665C" teeth={14} />
        <Gear x={870} y={120} r={150} fill="#23897A" bg="#14665C" teeth={11} />
        <Gear x={900} y={1290} r={250} fill="#1A7064" bg="#0F5450" teeth={16} />
        <Gear x={30} y={1330} r={170} fill="#23897A" bg="#0F5450" teeth={12} />
        <Gear x={-420} y={700} r={280} fill="#1A7064" bg="#125C54" teeth={16} />
        <Gear x={1350} y={640} r={300} fill="#1C7A6C" bg="#125C54" teeth={16} />
      </>
    ),
  },
  // A pond with lily pads; the dots are fireflies.
  'quick-count': {
    sky: ['#1E5B4E', '#174A56'],
    Art: () => (
      <>
        <Rings x={450} y={560} rs={[330, 460, 610]} stroke="#236658" w={12} />
        <Path d="M-40 260a120 120 0 1 0 40-60zM860 960a130 130 0 1 0 60-50zM60 1330a110 110 0 1 0 60-50zM800 150a90 90 0 1 0 40-40z" fill="#3B9A5C" />
        <Path d={disc(30, 300, 26) + disc(890, 1040, 28)} fill="#F6B6D2" />
        <Path d="M-150 1500C-130 1200-170 1000-110 760M1040 1500C1010 1240 1060 1100 1010 840M-60 1500C-70 1300-20 1180-40 1010" stroke="#2C7A4E" strokeWidth={22} strokeLinecap="round" fill="none" />
        <Path d="M-126 700v130M1000 780v130" stroke="#8A5A36" strokeWidth={44} strokeLinecap="round" />
      </>
    ),
  },
  // An observatory watching the sky.
  'blackout-arrival': {
    sky: ['#1C1F5E', '#3E3A92'],
    Art: () => (
      <>
        <Specks n={190} y1={1200} fill="#7F86DE" r={2} vary={3} />
        <Path d={`M${L} 420L${R}-640v120L${L} 560Z`} fill="#2A2C76" opacity={0.7} />
        <Hills y={1230} amp={50} fill="#25235F" shift={5} />
        <Path d="M90 1250v-90a110 110 0 0 1 220 0v90z" fill="#5E5AB8" />
        <Path d="M190 1060l84-96 44 38-80 92z" fill="#8984DC" />
        <Hills y={1310} amp={24} fill="#191848" shift={2} />
      </>
    ),
  },
};
