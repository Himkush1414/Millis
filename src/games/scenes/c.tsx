/** Worlds for levels 35–50. */
import { Circle, G, Path, Rect } from 'react-native-svg';
import { B, box, Cloud, disc, Hills, L, noise, Peaks, R, Rings, Specks, Stripes, Sun, T, Tiles } from './draw';
import type { Scene } from './types';

const Balloon = ({ x, y, s, c, d }: { x: number; y: number; s: number; c: string; d: string }) => (
  <G>
    <Path d={`M${x - 100 * s} ${y}a${100 * s} ${100 * s} 0 1 1 ${200 * s} 0c0 ${70 * s} ${-60 * s} ${110 * s} ${-74 * s} ${150 * s}h${-52 * s}c${-14 * s} ${-40 * s} ${-74 * s} ${-80 * s} ${-74 * s} ${-150 * s}z`} fill={c} />
    <Path d={`M${x - 34 * s} ${y - 94 * s}c${-30 * s} ${90 * s} 0 ${190 * s} ${10 * s} ${244 * s}h${48 * s}c${10 * s} ${-54 * s} ${40 * s} ${-154 * s} ${10 * s} ${-244 * s}z`} fill={d} />
    <Rect x={x - 26 * s} y={y + 176 * s} width={52 * s} height={36 * s} rx={8 * s} fill={d} />
  </G>
);

export const scenesC: Record<string, Scene> = {
  // Hot-air balloons: hold, fill, let go.
  'hold-rings': {
    sky: ['#7A3BB0', '#C255A0'],
    Art: () => (
      <>
        <Balloon x={60} y={240} s={1.1} c="#A04CB8" d="#8A3EAA" />
        <Balloon x={840} y={150} s={0.8} c="#A04CB8" d="#8A3EAA" />
        <Balloon x={870} y={1080} s={1.3} c="#CE68AC" d="#B4549E" />
        <Balloon x={-10} y={1060} s={0.7} c="#CE68AC" d="#B4549E" />
        <Cloud x={280} y={1330} s={1.3} fill="#D678B2" />
        <Cloud x={-300} y={1360} s={1.6} fill="#D678B2" />
        <Cloud x={860} y={1420} s={1.6} fill="#D678B2" />
      </>
    ),
  },
  // Heavy weather.
  'swipe-storm': {
    sky: ['#2B4A5E', '#3C6B74'],
    Art: () => (
      <>
        <Path d={Array.from({ length: 110 }, (_, i) => { const x = L + noise(i, 2) * (R - L); const y = 200 + noise(i, 5) * 1700; return `M${x.toFixed(0)} ${y.toFixed(0)}l-34 110`; }).join('')} stroke="#4C7E88" strokeWidth={8} strokeLinecap="round" />
        {[-1500, -1000, -520, -160, 320, 760, 1280, 1800, 2300].map((x, i) => <Cloud key={x} x={x} y={130 + (i % 2) * 70} s={2.1} fill={i % 2 ? '#22404F' : '#1D3847'} />)}
        <Path d="M120 250l-70 170h60l-50 160 150-210H140l50-120zM800 230l-54 130h46l-40 124 118-160h-54l38-94z" fill="#FFE27A" opacity={0.85} />
        <Hills y={1290} amp={40} fill="#22404F" shift={3} />
      </>
    ),
  },
  // Carnival tent.
  'liar-lights': {
    sky: ['#0F6E8C', '#0C5878'],
    Art: () => (
      <>
        <Path d={Array.from({ length: 12 }, (_, i) => { const a = -Math.PI * 0.02 + (i * Math.PI) / 11.5; return i % 2 ? '' : `M450-520L${450 + Math.cos(a) * 4200} ${-520 + Math.sin(a) * 4200}L${450 + Math.cos(a + 0.27) * 4200} ${-520 + Math.sin(a + 0.27) * 4200}Z`; }).join('')} fill="#157C98" />
        <Path d={`M${L} 60${Array.from({ length: 29 }, () => 'q75 110 150 0').join('')}V${T}H${L}Z`} fill="#B8384E" />
        <Path d={Array.from({ length: 29 }, (_, i) => disc(L + 75 + i * 150, 132, 12)).join('')} fill="#FFF3C9" />
        <Rect x={L} y={1290} width={R - L} height={B} fill="#0A4560" />
        <Path d={Array.from({ length: 22 }, (_, i) => `M${L + i * 200} 1290l100 70 100-70z`).join('')} fill="#F2B84A" opacity={0.7} />
      </>
    ),
  },
  // A street court.
  'bounce-keeper': {
    sky: ['#2F6E4F', '#275E52'],
    Art: () => (
      <>
        <Path d={Array.from({ length: 40 }, (_, i) => `M${L + i * 110} 60l55 55-55 55-55-55z`).join('') + Array.from({ length: 40 }, (_, i) => `M${L + i * 110} 170l55 55-55 55-55-55z`).join('') + Array.from({ length: 40 }, (_, i) => `M${L + i * 110} 280l55 55-55 55-55-55z`).join('')} stroke="#3C8262" strokeWidth={7} fill="none" />
        <Rect x={L} y={390} width={R - L} height={16} fill="#3C8262" />
        <Rect x={L} y={1190} width={R - L} height={B} fill="#1F4D48" />
        <Path d={`M${L} 1200H${R}`} stroke="#A9D8A0" strokeWidth={12} />
        <Path d="M250 1400a200 90 0 0 1 400 0" stroke="#A9D8A0" strokeWidth={12} fill="none" />
        <Path d="M-60 1190V520M960 1190V520" stroke="#1F4D48" strokeWidth={30} />
      </>
    ),
  },
  // Down a coral reef.
  'tunnel-weave': {
    sky: ['#0E5F7E', '#0B4668'],
    Art: () => (
      <>
        <Path d="M180-900L420 2400H700L520-900ZM700-900L860 2400H1000L860-900Z" fill="#126C8C" />
        <Path d={disc(300, 260, 14) + disc(340, 200, 9) + disc(620, 900, 16) + disc(590, 830, 9) + disc(420, 1180, 12) + disc(520, 420, 10)} stroke="#4FB0CC" strokeWidth={5} fill="none" />
      </>
    ),
  },
  // A navigator's chart by night.
  'star-compass': {
    sky: ['#372C86', '#4C3A9C'],
    Art: () => (
      <>
        <Specks n={130} fill="#8176D6" r={2} vary={4} />
        <Rings rs={[360, 600]} stroke="#5648AE" w={10} />
        <Path d="M450 80L510 640 450 700 390 640ZM450 1320L510 760 450 700 390 760ZM-60 700L390 640 450 700 390 760ZM960 700L510 640 450 700 510 760Z" fill="#5A4CB6" />
        <Path d="M170 260L420 610 450 700ZM730 260L480 610 450 700ZM170 1140L420 790 450 700ZM730 1140L480 790 450 700Z" fill="#4F42A8" />
      </>
    ),
  },
  // A server room.
  'code-burst': {
    sky: ['#0E3B3A', '#0B2F36'],
    Art: () => (
      <>
        <Path d={Array.from({ length: 14 }, (_, i) => box(L + i * 320, T, 280, B - T)).join('')} fill="#114645" />
        <Path d={Array.from({ length: 14 }, (_, c) => Array.from({ length: 30 }, (_, r) => box(L + c * 320 + 24, T + r * 110 + 20, 232, 70)).join('')).join('')} fill="#0D3838" />
        <Path d={Array.from({ length: 14 }, (_, c) => Array.from({ length: 30 }, (_, r) => (noise(c * 31 + r, 2) > 0.5 ? disc(L + c * 320 + 60, T + r * 110 + 55, 9) : '')).join('')).join('')} fill="#3DDC97" opacity={0.75} />
        <Path d={Array.from({ length: 14 }, (_, c) => Array.from({ length: 30 }, (_, r) => (noise(c * 17 + r, 5) > 0.7 ? disc(L + c * 320 + 96, T + r * 110 + 55, 9) : '')).join('')).join('')} fill="#FFC24A" opacity={0.75} />
      </>
    ),
  },
  // A gallery wall.
  'change-spot': {
    sky: ['#9A4B3C', '#8A3F3A'],
    Art: () => (
      <>
        <Stripes w={60} fill="#A3543F" y1={1210} />
        <Rect x={10} y={262} width={880} height={920} rx={18} fill="#D9A24A" />
        <Rect x={34} y={286} width={832} height={872} rx={8} fill="#5E2A34" />
        <Rect x={L} y={1210} width={R - L} height={B} fill="#5A2830" />
        <Rect x={L} y={1210} width={R - L} height={26} fill="#C98A52" />
        <Path d="M300-900V262M600-900V262" stroke="#5A2830" strokeWidth={8} />
        <Path d="M-420 320h260v360h-260zM1060 420h260v320h-260z" fill="#D9A24A" />
        <Path d="M-396 344h212v312h-212zM1084 444h212v272h-212z" fill="#5E8C8A" />
      </>
    ),
  },
  // Defending a small moon.
  'meteor-shield': {
    sky: ['#12305E', '#1B4A74'],
    Art: () => (
      <>
        <Specks n={150} fill="#5F8FC4" r={2} vary={4} />
        <Circle cx={450} cy={720} r={330} fill="#18406E" />
        <Path d="M-300 180C-60 60 120 120 260 40M1200 1300C960 1360 800 1280 640 1390" stroke="#28639A" strokeWidth={60} strokeLinecap="round" fill="none" opacity={0.6} />
        <Path d="M40 1210l60-50 70 26 26 70-50 60-80-6-40-50zM780 180l50-40 60 24 14 60-46 44-66-14z" fill="#2B5E8E" />
      </>
    ),
  },
  // Festival stage lights.
  'beat-lanes': {
    sky: ['#2A1C6A', '#4A1E78'],
    Art: () => (
      <>
        {['#3E53C8', '#A03AA0', '#B87A30', '#2F9070'].map((c, i) => <Path key={c} d={`M${112 + i * 225}-300L${i * 225} 1120h225Z`} fill={c} opacity={0.34} />)}
        <Path d={Array.from({ length: 48 }, (_, i) => { const h = 60 + noise(i, 4) * 200; return box(L + i * 90 + 8, 1400 - h, 74, h + 1100); }).join('')} fill="#5B2C98" />
        <Path d={box(L, 20, R - L, 26) + box(L, 90, R - L, 14)} fill="#1C1250" />
        <Path d={Array.from({ length: 24 }, (_, i) => `M${L + i * 180} 46l90 44 90-44`).join('')} stroke="#1C1250" strokeWidth={10} fill="none" />
      </>
    ),
  },
  // Half street, half meadow.
  'split-focus': {
    sky: ['#3A3F8E', '#3A3F8E'],
    Art: () => (
      <>
        <Path d={Array.from({ length: 9 }, (_, i) => box(L + i * 240, 640 + noise(i, 3) * 400, 200, B)).join('')} fill="#30347A" />
        <Rect x={L} y={1240} width={450 - L} height={B} fill="#25285F" />
        <Rect x={450} y={T} width={R} height={B - T} fill="#1F7A78" />
        <Path d={`M450 1080q220-140 450 0t450 0 450 0 450 0V${B}H450Z`} fill="#186560" />
        <Path d={`M450 1250q160-90 330 0t330 0 330 0 330 0 330 0V${B}H450Z`} fill="#12504E" />
        <Circle cx={800} cy={90} r={60} fill="#4FB3A4" />
      </>
    ),
  },
  // A forge.
  'hot-swarm': {
    sky: ['#4A2030', '#8A3524'],
    Art: () => (
      <>
        <Tiles w={210} h={100} gap={10} brick fill="#562636" y0={-900} y1={1100} />
        <Path d={`M${L} 1290${Array.from({ length: 22 }, (_, i) => `q50 ${-150 - noise(i, 2) * 120} 100 0t100 0`).join('')}V${B}H${L}Z`} fill="#C2481E" />
        <Path d={`M${L + 60} 1370${Array.from({ length: 22 }, (_, i) => `q50 ${-120 - noise(i, 6) * 90} 100 0t100 0`).join('')}V${B}H${L}Z`} fill="#F07A28" />
        <Path d={`M${L} 1450${Array.from({ length: 22 }, (_, i) => `q50 ${-80 - noise(i, 9) * 60} 100 0t100 0`).join('')}V${B}H${L}Z`} fill="#FFB53A" />
      </>
    ),
  },
  // High noon turning to sunset.
  'reflex-duel': {
    sky: ['#C2452E', '#F0913E'],
    Art: () => (
      <>
        <Sun x={450} y={520} r={250} fill="#FFC766" />
        <Path d={`M${L} 900H-420l40-170h180l40 170h160l30-90h120l30 90H700l50-240h220l50 240h200l40-130h240l40 130H${R}V${B}H${L}Z`} fill="#A83A34" />
        <Rect x={L} y={990} width={R - L} height={B} fill="#8A2C30" />
        <Path d="M60 1230V830M60 1060H-30V930M60 990h84V880M880 1300V960M880 1160h-80v-110M880 1100h74V990" stroke="#5A1D2C" strokeWidth={52} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <Hills y={1240} amp={20} fill="#6E2230" shift={2} />
      </>
    ),
  },
  // High sky, deep sea.
  'pitch-sort': {
    sky: ['#6E4CBE', '#6E4CBE'],
    Art: () => (
      <>
        <Sun x={730} y={210} r={80} fill="#D9C4FF" />
        <Cloud x={20} y={330} s={1.4} fill="#8566D2" />
        <Cloud x={600} y={560} s={1.1} fill="#8566D2" />
        <Path d="M250 180q30-34 60 0q30-34 60 0M130 480q24-28 48 0q24-28 48 0" stroke="#E8DCFF" strokeWidth={10} fill="none" strokeLinecap="round" />
        <Path d={`M${L} 700${Array.from({ length: 29 }, () => 'q37-26 75 0t75 0').join('')}V${B}H${L}Z`} fill="#2A3F8C" />
        <Rect x={L} y={960} width={R - L} height={B} fill="#22347A" />
        <Rect x={L} y={1190} width={R - L} height={B} fill="#1A2864" />
        <Path d="M130 1080c50-50 130-50 170 0-40 50-120 50-170 0zm170 0l50-36v72zM650 1290c36-36 94-36 124 0-30 36-88 36-124 0zm124 0l36-26v52z" fill="#5C78CC" />
      </>
    ),
  },
  // A blueprint.
  'task-switch': {
    sky: ['#1D4FA0', '#1A4492'],
    Art: () => (
      <>
        <Path d={`${Array.from({ length: 34 }, (_, i) => `M${L} ${T + i * 100}H${R}`).join('')}${Array.from({ length: 44 }, (_, i) => `M${L + i * 100} ${T}V${B}`).join('')}`} stroke="#285CB0" strokeWidth={3} />
        <Circle cx={70} cy={150} r={170} fill="none" stroke="#5B8FDC" strokeWidth={7} strokeDasharray="28 18" />
        <Path d="M70-60V360M-140 150H280M640 1110h340v340H640z M600 1280h420M810 1070v420" stroke="#5B8FDC" strokeWidth={7} strokeDasharray="28 18" fill="none" />
      </>
    ),
  },
  // The summit, with everything lit.
  'final-pulse': {
    sky: ['#2A2170', '#8A4AA8'],
    Art: () => (
      <>
        <Specks n={140} y1={900} fill="#A99BF0" r={2} vary={4} />
        <Path d={`M${L} 420C-600 120 200 620 900 300S2000 200 ${R} 380V560C2000 420 1500 520 900 520S-500 380 ${L} 640Z`} fill="#4FD0C0" opacity={0.22} />
        <Path d={`M${L} 300C-500 60 300 460 1000 160S2000 120 ${R} 220V330C2000 260 1500 380 1000 330S-400 210 ${L} 440Z`} fill="#FF9AD8" opacity={0.2} />
        <Peaks y={1330} h={330} step={460} fill="#5A3A94" shift={8} />
        <Path d="M450 1010L820 1420H80Z" fill="#432C7C" />
        <Path d="M450 1010l74 82-44 20-30-24-34 28-42-22z" fill="#F4ECFF" />
        <Hills y={1390} amp={24} fill="#2C1C5C" shift={1} />
      </>
    ),
  },
};
