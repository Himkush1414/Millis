/**
 * The five tiers as places. Each is one climb: teal hills at dawn, an amber city, a red
 * storm, a violet summit, and open space. Menus and covering moments stand in these.
 * Units match the game scenes: 900 wide, with the ground line at GROUND.
 */
import type { ComponentType } from 'react';
import { Circle, G, Path, Rect } from 'react-native-svg';
import type { TierId } from '@/engine/tiers';
import { B, box, Cloud, disc, Hills, L, Peaks, R, Skyline, Specks, Sun, T } from '@/games/scenes/draw';

export const GROUND = 1100;

export interface Scenery {
  sky: readonly [string, string];
  /** The colour at the very bottom, for the map and for overscroll. */
  floor: string;
  Art: ComponentType;
}

export const SCENERY: Record<TierId, Scenery> = {
  warmup: {
    sky: ['#0F6C93', '#3CC0AE'],
    floor: '#0B5560',
    Art: () => (
      <G>
        {/* dawn: the sun stands behind whoever is on stage, so no title or caption cuts its edge */}
        <Sun x={450} y={830} r={185} fill="#FFE9A8" halo="#FFF6CF" />
        <Cloud x={60} y={330} s={1.1} fill="#4FB3C0" />
        <Cloud x={560} y={170} s={0.9} fill="#2F93AC" />
        <Cloud x={-420} y={500} s={1.6} fill="#4FB3C0" />
        <Cloud x={1080} y={420} s={1.5} fill="#4FB3C0" />
        <Hills y={800} amp={90} step={520} fill="#2A9E97" shift={3} />
        <Hills y={940} amp={80} step={460} fill="#1C8386" shift={6} />
        <Path d={Array.from({ length: 22 }, (_, i) => `M${L + i * 200 + (i % 3) * 40} 1040l38-120 38 120z`).join('')} fill="#14706F" />
        <Hills y={1085} amp={34} step={640} fill="#0F6B69" shift={2} />
        <Hills y={1230} amp={40} step={520} fill="#0B5560" shift={9} />
        <Specks n={70} y0={1180} y1={1900} fill="#2FA38F" r={6} vary={5} seed={3} />
      </G>
    ),
  },
  rising: {
    sky: ['#7A2E6E', '#FF9A4D'],
    floor: '#5A2142',
    Art: () => (
      <G>
        <Sun x={450} y={760} r={190} fill="#FFD782" halo="#FFE7A8" />
        <Cloud x={40} y={260} s={1.1} fill="#A5487A" />
        <Cloud x={640} y={380} s={0.8} fill="#C45E74" />
        <Cloud x={1100} y={240} s={1.4} fill="#A5487A" />
        <Skyline y={1040} h={420} fill="#C2566A" lit="#FFC98A" seed={3} w={150} />
        <Skyline y={1080} h={260} fill="#8E3560" lit="#FFB870" seed={8} w={120} />
        <Rect x={L} y={1070} width={R - L} height={B} fill="#6E2A4E" />
        <Path d={box(L, 1070, R - L, 12)} fill="#FFB05C" />
        <Rect x={L} y={1230} width={R - L} height={B} fill="#5A2142" />
        <Path d={Array.from({ length: 22 }, (_, i) => box(L + i * 200, 1290, 110, 14)).join('')} fill="#A5487A" />
      </G>
    ),
  },
  beast: {
    sky: ['#4A0F2E', '#D63A2E'],
    floor: '#3A0A20',
    Art: () => (
      <G>
        <Cloud x={-60} y={250} s={2} fill="#6E1838" />
        <Cloud x={480} y={180} s={2.3} fill="#5D1433" />
        <Cloud x={-700} y={240} s={2.4} fill="#5D1433" />
        <Cloud x={1180} y={260} s={2.4} fill="#6E1838" />
        {/* bolts keep to the sides, clear of titles */}
        <Path d="M90 480L10 680H74L26 850L186 612H114L170 480Z" fill="#FFD25E" />
        <Path d="M806 520L752 664H796L764 790L874 618H824L862 520Z" fill="#FF9F4A" />
        <Peaks y={900} h={260} step={340} fill="#A02235" shift={2} />
        <Peaks y={1010} h={190} step={260} fill="#7A172F" shift={5} />
        <Path d={`M${L} 1080H${R}V${B}H${L}Z`} fill="#521028" />
        <Path d="M-900 1180L-300 1160L40 1200L380 1168L700 1206L1300 1172L1900 1200" stroke="#FF7A3D" strokeWidth={12} fill="none" strokeLinejoin="round" />
        <Path d="M40 1200L120 1300L60 1400M700 1206L640 1320" stroke="#FF7A3D" strokeWidth={9} fill="none" strokeLinejoin="round" />
        <Specks n={46} y0={420} y1={1050} fill="#FFB35C" r={3} vary={5} seed={7} />
      </G>
    ),
  },
  legendary: {
    sky: ['#2A1A6E', '#B45BC9'],
    floor: '#2B1560',
    Art: () => (
      <G>
        <Specks n={110} y0={T} y1={640} fill="#F3E6FF" r={2.5} vary={4} seed={2} />
        {/* the moon rises in the pass, low enough that captions and titles end above it on every screen */}
        <Sun x={450} y={990} r={135} fill="#FFE08A" halo="#FFE9B0" />
        <Path d={`M${L} 560C-600 420 0 700 500 540S1700 420 ${R} 560V470C1700 330 1000 560 500 440S-600 330 ${L} 470Z`} fill="#8D6BFF" opacity={0.35} />
        <Path d="M-700 1050L-420 640L-250 830L40 480L300 960L450 1040L600 960L850 560L1110 850L1290 660L1600 1050Z" fill="#7A3FB0" />
        <Path d="M40 480L-75 619L-22 596L30 664L74 596L104 598Z" fill="#C9A0E0" />
        <Path d="M850 560L786 662L826 646L868 694L904 640L942 663Z" fill="#B48AD6" />
        <Peaks y={1010} h={150} step={300} fill="#55288F" shift={4} />
        <Hills y={1080} amp={26} step={700} fill="#3E1D78" shift={2} />
        <Hills y={1240} amp={36} step={480} fill="#2B1560" shift={7} />
      </G>
    ),
  },
  beyond: {
    sky: ['#0E1046', '#5A2BB8'],
    floor: '#2C1A78',
    Art: () => (
      <G>
        <Specks n={190} y0={T} y1={1400} fill="#DDF4FF" r={2.5} vary={5} seed={5} />
        <Path d={`M${L} 200L${R} -500V-260L${L} 440Z`} fill="#7C5BFF" opacity={0.18} />
        <G transform="translate(120 -330)">
          <Circle cx={650} cy={430} r={150} fill="#FF7CC8" />
          <Path d="M516 364A150 150 0 0 1 784 364Z" fill="#FF9FD8" />
          <Path d="M502 466H798A150 150 0 0 1 774 516H526A150 150 0 0 1 502 466Z" fill="#E255AE" />
          <Path d="M430 510C410 465 570 385 695 355S905 310 915 346" stroke="#7CF7FF" strokeWidth={14} fill="none" strokeLinecap="round" />
        </G>
        <Circle cx={90} cy={760} r={58} fill="#4FD6E8" />
        <Path d={disc(72, 744, 13) + disc(108, 784, 9)} fill="#2FA9C9" />
        {/* the surface of a small moon */}
        <Hills y={1060} amp={46} step={760} fill="#7C5BFF" shift={1} />
        <Hills y={1110} amp={34} step={620} fill="#5334B8" shift={5} />
        <Path d={[[40, 1230, 90], [520, 1290, 130], [860, 1200, 70], [-420, 1260, 120], [1280, 1280, 110]].map(([x, y, r]) => `M${x! - r!} ${y}a${r} ${r! * 0.28} 0 1 0 ${2 * r!} 0a${r} ${r! * 0.28} 0 1 0 ${-2 * r!} 0Z`).join('')} fill="#3E2496" />
        <Hills y={1420} amp={40} step={520} fill="#2C1A78" shift={8} />
      </G>
    ),
  },
};
