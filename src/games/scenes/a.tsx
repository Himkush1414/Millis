/** Worlds for levels 1–17. One idea per game, taken from what you do in it. */
import { Circle, G, Path, Rect } from 'react-native-svg';
import { B, box, Burst, Cloud, disc, Hills, L, Peaks, R, Rings, Skyline, Specks, Stripes, Sun, T, Tiles } from './draw';
import type { Scene } from './types';

export const scenesA: Record<string, Scene> = {
  // Dawn over soft hills: the calm start.
  'first-spark': {
    sky: ['#0E5E7C', '#16868F'],
    Art: () => (
      <>
        <Sun x={450} y={170} r={150} fill="#2C93A0" halo="#8FF0E2" />
        <Cloud x={-120} y={330} fill="#1C7A8C" />
        <Cloud x={700} y={250} s={1.2} fill="#1C7A8C" />
        <Hills y={940} amp={70} fill="#12727F" shift={1} />
        <Hills y={1130} amp={60} step={360} fill="#0F6070" shift={4} />
        <Hills y={1330} amp={40} step={300} fill="#0B4C5C" shift={8} />
      </>
    ),
  },
  // A back garden with a mown lawn and a fence.
  'mole-mash': {
    sky: ['#2A8FA8', '#5DB56A'],
    Art: () => (
      <>
        <Cloud x={60} y={150} fill="#4AA5B6" />
        <Cloud x={640} y={90} fill="#4AA5B6" />
        <Hills y={270} amp={34} fill="#2F8C58" shift={2} />
        <Path d={Array.from({ length: 48 }, (_, i) => `M${L + i * 92} 330v-110l31-32 31 32v110z`).join('')} fill="#E9D9AE" opacity={0.5} />
        <Path d={box(L, 262, R - L, 20)} fill="#E9D9AE" opacity={0.5} />
        <Rect x={L} y={320} width={R - L} height={B} fill="#2E8B4F" />
        <Stripes w={150} fill="#34985A" y0={320} />
        <Specks n={90} y0={1240} y1={1900} fill="#FFE68A" r={7} vary={5} seed={3} />
        <Specks n={60} y0={1240} y1={1900} fill="#FFFFFF" r={7} vary={5} seed={6} />
      </>
    ),
  },
  // A city street at dusk.
  'green-light': {
    sky: ['#2B2F77', '#5B4A9E'],
    Art: () => (
      <>
        <Skyline y={1180} h={760} fill="#33357F" lit="#5A58A8" seed={2} w={170} />
        <Skyline y={1230} h={380} fill="#262862" lit="#6E6AC0" seed={5} w={140} />
        <Rect x={L} y={1220} width={R - L} height={B} fill="#1D1F4C" />
        <Path d={Array.from({ length: 24 }, (_, i) => box(L + i * 190, 1330, 110, 14)).join('')} fill="#6E6AC0" />
      </>
    ),
  },
  // A sea chart: islands, soundings, a compass line.
  'dot-trail': {
    sky: ['#137F8C', '#0E6A86'],
    Art: () => (
      <>
        <Path d={`${Array.from({ length: 12 }, (_, i) => `M${L} ${T + i * 300}H${R}`).join('')}${Array.from({ length: 16 }, (_, i) => `M${L + i * 300} ${T}V${B}`).join('')}`} stroke="#1E8E9A" strokeWidth={4} fill="none" />
        <Path d="M-60 120C80 60 210 130 190 230C170 330 40 340-60 300C-160 270-170 170-60 120Z" fill="#2AA58E" />
        <Path d="M-30 160C60 130 140 160 130 220C120 280 30 290-40 260C-100 240-100 185-30 160Z" fill="#E7D08C" opacity={0.6} />
        <Path d="M820 1180C960 1140 1100 1200 1080 1300C1060 1400 900 1410 830 1360C760 1310 740 1210 820 1180Z" fill="#2AA58E" />
        <Path d="M860 1220C940 1200 1010 1230 1000 1290C990 1340 910 1350 870 1320C830 1290 820 1235 860 1220Z" fill="#E7D08C" opacity={0.6} />
        <Path d="M-200 1320C-60 1290 60 1330 90 1400C100 1450 0 1480-120 1470Z" fill="#2AA58E" />
        <Path d="M700 60q40-26 80 0t80 0 80 0M60 1190q40-26 80 0t80 0 80 0" stroke="#4FB9BE" strokeWidth={8} fill="none" strokeLinecap="round" />
      </>
    ),
  },
  // An old brick workshop with bulbs on cables.
  'light-chain': {
    sky: ['#6A2C3A', '#4F2036'],
    Art: () => (
      <>
        <Tiles w={190} h={84} gap={8} brick fill="#743344" y0={-840} y1={2300} />
        <Tiles w={190} h={84} gap={8} brick every={6} fill="#823D4C" y0={-840} y1={2300} seed={4} />
        <Path d={`M${L} -200Q-900 -90-450 -200T450 -200 1350 -200 2250 -200`} stroke="#35142A" strokeWidth={12} fill="none" />
        <Rect x={L} y={1290} width={R - L} height={B} fill="#3A1730" />
        <Rect x={L} y={1290} width={R - L} height={18} fill="#8E4A55" />
      </>
    ),
  },
  // Launch pad, minutes before lift-off.
  'zero-stop': {
    sky: ['#1B2A6B', '#3B6FB6'],
    Art: () => (
      <>
        <Specks n={90} y1={700} fill="#8FB4F0" r={3} />
        <Hills y={1210} amp={30} fill="#27509A" shift={3} />
        <Rect x={L} y={1250} width={R - L} height={B} fill="#1D3D7E" />
        <G opacity={0.9}>
          <Path d="M60 1250V560h26v690zM150 1250V560h26v690z" fill="#2D59A6" />
          <Path d="M73 1220L163 1100 73 980 163 860 73 740 163 620" stroke="#2D59A6" strokeWidth={14} fill="none" />
          <Path d="M790 1250l-54-10 24-150V760c0-90 34-150 60-180 26 30 60 90 60 180v330l24 150z" fill="#3F7ED0" />
          <Circle cx={820} cy={790} r={26} fill="#1B2A6B" />
        </G>
        <Cloud x={560} y={1290} s={1.5} fill="#4C86D2" />
        <Cloud x={-60} y={1310} s={1.2} fill="#4C86D2" />
      </>
    ),
  },
  // A record on a turntable.
  'pulse-sync': {
    sky: ['#4B2A8C', '#6A34A4'],
    Art: () => (
      <>
        <Circle cx={450} cy={700} r={620} fill="#3A2076" />
        <Rings rs={[580, 520, 460, 400, 340, 280]} stroke="#44288A" w={16} />
        <Path d="M980 60L820 420 700 520" stroke="#A889E8" strokeWidth={34} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={0.7} />
        <Circle cx={980} cy={60} r={90} fill="#8C6BD6" />
        <Path d={disc(30, 1420, 60) + disc(200, 1420, 60)} fill="#8C6BD6" />
      </>
    ),
  },
  // Deep space with neighbours.
  orbit: {
    sky: ['#1A1C52', '#30206A'],
    Art: () => (
      <>
        <Specks n={160} fill="#8C93E0" r={2} vary={4} />
        <Circle cx={60} cy={1330} r={260} fill="#4A3FA6" />
        <Path d="M-190 1330a250 90-18 0 0 500-60" stroke="#6E62CC" strokeWidth={30} fill="none" />
        <Circle cx={840} cy={110} r={110} fill="#B0567E" />
        <Path d="M736 90q60 26 200-10M742 150q80 22 180-14" stroke="#CB7193" strokeWidth={16} fill="none" />
      </>
    ),
  },
  // Cotton-candy sky with balloons in pairs.
  'twin-taps': {
    sky: ['#8E3E9E', '#D65C9A'],
    Art: () => (
      <>
        <Cloud x={-140} y={300} s={1.6} fill="#B04FA2" />
        <Cloud x={620} y={210} s={1.3} fill="#B04FA2" />
        <Cloud x={-60} y={900} s={1.1} fill="#C158A0" />
        <Cloud x={690} y={820} s={1.5} fill="#C158A0" />
        <Hills y={1230} amp={60} step={260} fill="#E67AAE" shift={2} />
        <Hills y={1340} amp={50} step={300} fill="#F09ABF" shift={7} />
      </>
    ),
  },
  // A comic page.
  'word-clash': {
    sky: ['#D9641E', '#C2432A'],
    Art: () => (
      <>
        <Burst n={14} y={560} fill="#E3772A" />
        <Path d={Array.from({ length: 34 }, (_, r) => Array.from({ length: 44 }, (_, c) => (r > 16 + (c % 3) ? disc(L + c * 100 + (r % 2) * 50, T + r * 96, 6 + (r - 16) * 1.6) : '')).join('')).join('')} fill="#A83224" />
        <Path d="M-300 60L120-60 90 90 240 60 60 260 100 380-300 330Z" fill="#F2A23A" opacity={0.75} />
      </>
    ),
  },
  // A desert highway seen from above.
  'lane-dodge': {
    sky: ['#B5652A', '#A85628'],
    Art: () => (
      <>
        <Specks n={130} fill="#96491F" r={8} vary={16} seed={5} />
        <Rect x={16} y={T} width={868} height={B - T} fill="#4A3550" />
        <Path d={box(30, T, 14, B - T) + box(856, T, 14, B - T)} fill="#F6D9A0" />
        <Path d={Array.from({ length: 20 }, (_, i) => box(294, T + i * 170, 12, 90) + box(594, T + i * 170, 12, 90)).join('')} fill="#7A5A78" />
        <Path d="M-190 420v-150M-190 340h-50v-60M-190 370h46v-70M1120 980v-160M1120 900h54v-60" stroke="#5F8A4A" strokeWidth={34} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </>
    ),
  },
  // Picnic cloth.
  'odd-one-out': {
    sky: ['#1F7A74', '#1B6C72'],
    Art: () => (
      <>
        <Stripes w={100} fill="#23847C" />
        <Path d={Array.from({ length: 17 }, (_, i) => box(L, T + i * 200, R - L, 100)).join('')} fill="#2A9488" opacity={0.5} />
        <Rect x={40} y={230} width={820} height={820} rx={56} fill="#E9C98E" />
        <Rect x={40} y={230} width={820} height={796} rx={56} fill="#F7E3B4" />
        <Circle cx={140} cy={1290} r={110} fill="#F4F1E4" opacity={0.85} />
        <Circle cx={140} cy={1290} r={74} fill="#B5533C" opacity={0.9} />
      </>
    ),
  },
  // Stage curtains and a spotlight.
  'sound-snap': {
    sky: ['#7A1F4E', '#5E1748'],
    Art: () => (
      <>
        <Path d="M450-900L1000 1230H-100Z" fill="#94305F" opacity={0.6} />
        <Stripes w={46} fill="#A82A55" x0={-1700} x1={70} y1={1230} />
        <Path d={box(-1700, T, 1720, 1230 - T)} fill="#8E2350" opacity={0.6} />
        <Stripes w={46} fill="#A82A55" x0={880} x1={2600} y1={1230} />
        <Path d={box(880, T, 1720, 1230 - T)} fill="#8E2350" opacity={0.6} />
        <Path d={`M${L} -60${Array.from({ length: 22 }, () => 'q100 170 200 0').join('')}V${T}H${L}Z`} fill="#C43A5E" />
        <Rect x={L} y={1210} width={R - L} height={B} fill="#47123C" />
        <Rect x={L} y={1210} width={R - L} height={20} fill="#D9607A" />
      </>
    ),
  },
  // Mountains reflected in a still lake.
  'mirror-tap': {
    sky: ['#2F6FA8', '#2B628F'],
    Art: () => (
      <>
        <Sun x={690} y={130} r={70} fill="#8CC4E6" />
        <Peaks y={700} h={420} step={420} fill="#2A5F98" shift={2} />
        <Peaks y={700} h={220} step={260} fill="#23528A" shift={6} />
        <Rect x={L} y={700} width={R - L} height={B} fill="#2A6596" />
        <G opacity={0.55}>
          <Path d={box(L, 700, 1, 1)} fill="none" />
          <Peaks y={700} h={420} step={420} fill="#25588C" shift={2} flip />
        </G>
        <Path d="M-100 1190h260M640 1270h320M260 1340h180M-300 1050h180M1000 1100h260" stroke="#6FB2DA" strokeWidth={8} strokeLinecap="round" />
      </>
    ),
  },
  // A vault corridor.
  'laser-gate': {
    sky: ['#5A1626', '#3E0F22'],
    Art: () => (
      <>
        <Path d={`M${L} ${T}L210 300V760L${L} ${B}Z`} fill="#6E1C2E" />
        <Path d={`M${R} ${T}L690 300V760L${R} ${B}Z`} fill="#6E1C2E" />
        <Path d={`M210 760H690L${R} ${B}H${L}Z`} fill="#4B1226" />
        <Path d="M210 300H690V760H210Z" fill="#2C0A1A" />
        <Path d="M60 130L60 900M-140-80L-140 1130M840 130V900M1040-80V1130" stroke="#8C2A3C" strokeWidth={22} />
        <Path d={`M330 760L-500 ${B}M570 760L1400 ${B}M450 760V${B}`} stroke="#6E1C2E" strokeWidth={10} />
      </>
    ),
  },
  // Sonar.
  'peripheral-ping': {
    sky: ['#0B4A3C', '#0A3F3A'],
    Art: () => (
      <>
        <Rings rs={[230, 400, 570, 740, 920]} stroke="#12604D" w={8} />
        <Path d={`M450 ${T}V${B}M${L} 700H${R}`} stroke="#12604D" strokeWidth={6} />
        <Path d="M450 700L1500-420 1980 200Z" fill="#17705A" opacity={0.55} />
        <Path d={Array.from({ length: 36 }, (_, i) => { const a = (i / 36) * Math.PI * 2; return `M${450 + Math.cos(a) * 900} ${700 + Math.sin(a) * 900}L${450 + Math.cos(a) * 940} ${700 + Math.sin(a) * 940}`; }).join('')} stroke="#1C8268" strokeWidth={10} />
      </>
    ),
  },
  // Honeycomb.
  'number-rush': {
    sky: ['#B4571A', '#8E3A18'],
    Art: () => {
      const hex = (x: number, y: number, r: number) => `M${x} ${y - r}l${r * 0.87} ${r / 2}v${r}l${-r * 0.87} ${r / 2}l${-r * 0.87} ${-r / 2}v${-r}z`;
      let d = '';
      let e = '';
      for (let r = 0; r < 18; r++) for (let c = 0; c < 23; c++) {
        const p = hex(L + c * 196 + (r % 2) * 98, T + r * 170 + 60, 106);
        if ((r * 7 + c * 5) % 11 === 0) e += p; else d += p;
      }
      return (<><Path d={d} fill="#A64D1A" /><Path d={e} fill="#D9852A" opacity={0.7} /></>);
    },
  },
};

