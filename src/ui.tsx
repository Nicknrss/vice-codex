import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { image, inApp, type State } from './api';
import type { Award } from './awards';
import type { Goal } from './guide';
import type { MapMarker, MapPack, MapProgress } from './shared/map';
import { LOCALE } from './strings';

export type PageId = 'inicio' | 'guia' | 'missoes' | 'segredos' | 'armas' | 'carros' | 'codigos' | 'mapa' | 'conquistas' | 'comunidade' | 'mods' | 'save' | 'busca' | 'dicas' | 'config';
/** O que o mapa deve mostrar ao abrir. */
export interface MapAsk { title?: string; ids?: string[]; focus?: string; cats?: string[] }
export interface Codex {
  state: State | null;
  goals: Goal[];
  awards: Award[];
  overall: number | null;
  pack: MapPack | null;
  progress: MapProgress;
  regionOf(m: { x: number; y: number }): string;
  mark(id: string, done: boolean): void;
  checks: Record<string, true>;
  check(id: string, on: boolean): void;
  manual: Record<string, number>;
  setManual(id: string, n: number): void;
  go(page: PageId, id?: string): void;
  openMap(ask: MapAsk): void;
  zoom(url: string): void;
  /** O save diz que já foi feito: não precisa marcar. */
  bySave: Record<'missions' | 'spots' | 'weapons' | 'events' | 'tasks' | 'vehicles' | 'tools', Set<string>> & { animals: Record<string, number>; counts: Record<string, [number, number]>; decks: number | null };
  /** Onde o personagem estava no último save, em pixels do mapa. */
  player: { x: number; y: number } | null;
  builds: Record<string, Build>;
  setBuild(id: string, b: Build | null): void;
}
/** Uma montagem guardada de arma ou carro. */
export interface Build { type: 'arma' | 'carro'; name: string; kind?: string; ultimate?: boolean; picks: Record<string, string> }
export const CodexContext = createContext<Codex>(null!);
export const useCodex = () => useContext(CodexContext);

const ICONS: Record<string, string> = {
  overlay: 'M10 19H3V5h18v6M13 14h8v5h-8z', grow: 'M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7', arrow: 'M12 20V5M6 11l6-6 6 6',
  inicio: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', guia: 'M20.5 10a9 9 0 1 1-5-6.3M8.5 11.5l3.2 3.2L21 5.4', missoes: 'M5 21V4h11l-1.5 4L16 12H5', segredos: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  armas: 'M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM12 2v6M12 16v6M2 12h6M16 12h6', carros: 'M4 16v-4l2.2-5.5h11.6L20 12v4zM4 12h16M6 16v2.5M18 16v2.5', codigos: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3M12 14.5v2', mapa: 'M9 4 3.5 6.5v13L9 17l6 3 5.5-2.5v-13L15 7zM9 4v13M15 7v13',
  conquistas: 'M7 4h10v6a5 5 0 0 1-10 0zM7 6H4c0 3 1 4.5 3.3 5M17 6h3c0 3-1 4.5-3.3 5M12 15v4M8.5 20h7', save: 'M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6', comunidade: 'M9 5a3.2 3.2 0 1 0 0 6.4A3.2 3.2 0 0 0 9 5zM3 19c0-3.5 2.5-5.5 6-5.5s6 2 6 5.5M16 5.4a3 3 0 0 1 0 5.8M17.5 13.8c2.2.6 3.5 2.4 3.5 5.2', mods: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9',
  busca: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.5 15.5L20 20', dicas: 'M9.5 17.5h5M10 20.5h4M12 3.5a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2v1h5v-1c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3.5z',
  search: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.5 15.5L20 20', settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4',
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4', moon: 'M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z',
  pin: 'M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21zM12 7a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z', back: 'M15 5l-7 7 7 7', check: 'M20 6 9 17l-5-5', close: 'M6 6l12 12M18 6 6 18', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14',
  globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18', offline: 'M4 4l16 16M12 19h.01M8.5 15.5a5 5 0 0 1 7 0M5 12a10 10 0 0 1 4.5-2.7M2 8.5A15 15 0 0 1 6 5.9M13 9a10 10 0 0 1 6 3M10.5 5a15 15 0 0 1 11.5 3.5',
  bell: 'M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15zM10 21h4', star: 'M12 3l2.7 5.8 6.3.8-4.6 4.4 1.2 6.3L12 17.2l-5.6 3.1 1.2-6.3L3 9.6l6.3-.8z', fit: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', me: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v3M12 19v3M2 12h3M19 12h3', filter: 'M4 6h16M7 12h10M10 18h4', flag: 'M5 21V4h11l-1.5 4L16 12H5', send: 'M4 11.5 20 4l-5.5 16-3.2-6.8zM20 4l-8.7 9.2', help: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9.4 9.3a2.7 2.7 0 1 1 3.7 2.6c-.8.4-1.1.9-1.1 1.8M12 16.8v.1', next: 'M9 5l7 7-7 7',
};
export const Icon = ({ id }: { id: string }) => (
  <svg className="i" viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[id]} pathLength={1} /></svg>
);

/** O ícone do app, em traço vivo: o mesmo desenho de icon.svg. */
/** O VC e, embaixo, o nome escrito a pincel. O desenho das letras vem da Kaushan Script (OFL). */
export const Logo = () => (
  <span className="logo" aria-hidden="true">
    <svg viewBox="0 0 640 240"><defs><linearGradient id="lg-l" x1="0" y1="0" x2=".55" y2="1"><stop stopColor="#ff4fa3" /><stop offset="1" stopColor="#22d3ee" /></linearGradient><linearGradient id="lg-r" x1="1" y1="0" x2=".3" y2="1"><stop stopColor="#22d3ee" /><stop offset="1" stopColor="#137483" /></linearGradient><linearGradient id="lg-c" x1="1" y1="0" x2="0" y2="1"><stop stopColor="#ff4fa3" /><stop offset=".55" stopColor="#22d3ee" /><stop offset="1" stopColor="#ff4fa3" /></linearGradient></defs><path d="M152 146L238 0H304L178 214Q165 235 152 235Z" fill="url(#lg-r)" /><path d="M0 0H66L152 146V235Q139 235 126 214Z" fill="url(#lg-l)" /><path d="M640 0L594 58H432Q376 58 376 120Q376 182 432 182H604L558 240H420Q308 240 308 120Q308 0 420 0Z" fill="url(#lg-c)" /></svg>
    <svg className="script" viewBox="92 -336 1672 372"><path d="M167.6 25.6Q158.4 30.4 148 30.4Q135.2 28.8 123.4 24Q111.6 19.2 106 12.4Q102.8 -7.2 100.8 -23.6Q98.8 -40 97.6 -54.6Q96.4 -69.2 96 -82.6Q95.6 -96 95.6 -109.6Q95.6 -127.6 96 -147.6Q96.4 -167.6 97 -190.2Q97.6 -212.8 98 -238.6Q98.4 -264.4 98.4 -294.8Q103.6 -294.8 114 -291.8Q124.4 -288.8 134.6 -284.8Q144.8 -280.8 152.8 -276.6Q160.8 -272.4 161.6 -269.6Q157.6 -258.4 154.6 -240.4Q151.6 -222.4 149.8 -200.4Q148 -178.4 147.2 -154Q146.4 -129.6 146.4 -105.6Q146.4 -87.6 146.8 -73.4Q147.2 -59.2 147.8 -47.8Q148.4 -36.4 149.6 -26.6Q150.8 -16.8 152.4 -7.2Q163.6 -41.2 177 -75.2Q190.4 -109.2 204.6 -140.6Q218.8 -172 232.8 -199.2Q246.8 -226.4 259.4 -246.6Q272 -266.8 282 -278.6Q292 -290.4 298.4 -291.2Q302.8 -290.4 307.8 -287.8Q312.8 -285.2 317.2 -281.6Q321.6 -278 325.2 -273.6Q328.8 -269.2 330.8 -264.8Q316 -259.6 299 -240.4Q282 -221.2 264.8 -194.2Q247.6 -167.2 231.4 -135.4Q215.2 -103.6 202.2 -73.2Q189.2 -42.8 180 -16.4Q170.8 10 167.6 25.6ZM299.2 -22.8Q299.2 -37.2 303.8 -60.2Q308.4 -83.2 315.8 -109.8Q323.2 -136.4 332.8 -164.2Q342.4 -192 352.4 -216.4Q362.4 -240.8 372 -259.2Q381.6 -277.6 389.2 -285.6Q393.2 -285.2 399.8 -282.6Q406.4 -280 413.2 -276.4Q420 -272.8 425.6 -268.6Q431.2 -264.4 432.8 -260.8Q421.2 -250.4 409.8 -229.4Q398.4 -208.4 387.8 -181.6Q377.2 -154.8 368 -125Q358.8 -95.2 352 -67.2Q345.2 -39.2 341.4 -15.2Q337.6 8.8 337.6 23.6Q337.6 30.4 338.8 32Q330 31.6 326 29Q322 26.4 319.8 23.4Q317.6 20.4 315.8 17.4Q314 14.4 310.4 12.8Q307.6 11.6 305.6 7.2Q303.6 2.8 302.2 -2.6Q300.8 -8 300 -13.6Q299.2 -19.2 299.2 -22.8ZM414 -70.4Q414 -93.2 423.4 -114.6Q432.8 -136 448.2 -152.6Q463.6 -169.2 483.4 -179.4Q503.2 -189.6 524.4 -189.6Q545.2 -189.6 556.4 -179.2Q567.6 -168.8 567.6 -149.6Q567.6 -140.4 565 -131.8Q562.4 -123.2 558.2 -116.4Q554 -109.6 548.4 -105.4Q542.8 -101.2 537.2 -101.2Q532.4 -101.2 527.4 -104.2Q522.4 -107.2 519.2 -112Q546 -136.4 546 -156.4Q546 -168 536.8 -168Q528.8 -168 516.8 -160.4Q504.8 -152.8 493.6 -140.4Q476.4 -121.2 467.4 -97.8Q458.4 -74.4 458.4 -48.8Q458.4 -16.4 472.8 -10Q478.8 -10.8 486.8 -13.6Q494.8 -16.4 504 -21Q513.2 -25.6 523 -31.6Q532.8 -37.6 542 -44.4Q543.6 -43.2 544.8 -40.8Q546 -38.4 546 -36.4Q539.2 -28 530.4 -20Q521.6 -12 512 -5.4Q502.4 1.2 493.4 5.8Q484.4 10.4 477.6 11.6Q464.4 10.4 452.8 3.4Q441.2 -3.6 432.6 -14.8Q424 -26 419 -40.4Q414 -54.8 414 -70.4ZM722.8 -165.6Q721.2 -140.8 714 -123Q706.8 -105.2 693.4 -91.8Q680 -78.4 660.8 -67.6Q641.6 -56.8 616 -46.8Q616 -44.4 615.8 -41.8Q615.6 -39.2 615.6 -36.4Q615.6 -31.2 616.4 -25.6Q617.2 -20 619.2 -15.2Q621.2 -10.4 624.8 -7.4Q628.4 -4.4 634 -4.4Q644.8 -4.4 655.2 -9.2Q665.6 -14 675 -21Q684.4 -28 692.6 -36.2Q700.8 -44.4 707.2 -51.2Q711.2 -47.6 714 -44.4Q696 -20.4 674.6 -4.6Q653.2 11.2 634 15.6Q606.4 12.4 591 -4.6Q575.6 -21.6 575.6 -45.6Q575.6 -62 580.2 -79Q584.8 -96 593 -111.8Q601.2 -127.6 612.2 -141.6Q623.2 -155.6 635.8 -166Q648.4 -176.4 661.8 -182.4Q675.2 -188.4 688.4 -188.4Q706.8 -186 722.8 -165.6ZM695.2 -152.4Q684.4 -150.8 672.8 -143.6Q661.2 -136.4 651 -124.4Q640.8 -112.4 632.4 -96.4Q624 -80.4 619.2 -62Q651.2 -78 672.4 -101.4Q693.6 -124.8 695.2 -152.4ZM854.4 -78.4Q854.4 -106.4 861 -133.4Q867.6 -160.4 879.6 -184.6Q891.6 -208.8 908.2 -229Q924.8 -249.2 944.6 -264Q964.4 -278.8 986.8 -287Q1009.2 -295.2 1032.8 -295.2Q1060.4 -295.2 1075.8 -283.6Q1091.2 -272 1091.2 -251.2Q1091.2 -243.2 1089 -234.8Q1086.8 -226.4 1082.6 -218.2Q1078.4 -210 1072.8 -202.4Q1067.2 -194.8 1060.4 -189.2Q1050 -190.8 1042.4 -198.6Q1034.8 -206.4 1032.8 -216.8Q1046.8 -228.4 1055 -241Q1063.2 -253.6 1063.2 -264Q1063.2 -281.6 1041.2 -281.6Q1032 -281.6 1022.2 -277.8Q1012.4 -274 1002.4 -267.2Q992.4 -260.4 983 -250.8Q973.6 -241.2 965.6 -229.6Q910 -149.6 910 -66Q910 -36.4 919.2 -18.4Q928.4 -0.4 943.6 2.8Q960.8 -1.2 987.2 -19.2Q1013.6 -37.2 1044.8 -66Q1048.8 -62 1049.6 -57.6Q1038 -42.4 1025.6 -28.4Q1013.2 -14.4 1001 -2.8Q988.8 8.8 977 17.6Q965.2 26.4 955.2 31.2Q905.6 30.4 880 2.8Q854.4 -24.8 854.4 -78.4ZM1125.2 14Q1102.4 11.6 1088.8 -6Q1075.2 -23.6 1075.2 -50.8Q1075.2 -66.8 1080 -84Q1084.8 -101.2 1093.6 -117.4Q1102.4 -133.6 1114.4 -148Q1126.4 -162.4 1140.4 -172.8Q1162.4 -189.2 1181.6 -189.2Q1194.4 -182.4 1206.8 -160.8Q1208.8 -160.8 1210.4 -161Q1212 -161.2 1214 -161.2Q1235.2 -161.2 1235.2 -123.6Q1235.2 -98.4 1227 -75.8Q1218.8 -53.2 1204.2 -34.8Q1189.6 -16.4 1169.4 -3.8Q1149.2 8.8 1125.2 14ZM1145.6 -112Q1138.8 -102.8 1132.8 -92Q1126.8 -81.2 1122.4 -70.2Q1118 -59.2 1115.6 -49Q1113.2 -38.8 1113.2 -30.8Q1113.2 -21.2 1116.4 -12.4Q1119.6 -3.6 1123.6 -2.4Q1141.6 -6.4 1156.6 -17.4Q1171.6 -28.4 1182.6 -44.8Q1193.6 -61.2 1199.8 -82Q1206 -102.8 1206 -126.4Q1206 -136.8 1204.8 -142.8Q1203.6 -148.8 1200.8 -153.2Q1183.2 -148 1169.4 -136.4Q1155.6 -124.8 1145.6 -112ZM1341.6 -186.8Q1349.6 -186.8 1360 -182Q1370.4 -177.2 1378.4 -169.6Q1376.4 -185.6 1373.4 -199.8Q1370.4 -214 1364.6 -229.2Q1358.8 -244.4 1349.2 -262.4Q1339.6 -280.4 1325.2 -303.6Q1326.4 -307.2 1330.6 -312Q1334.8 -316.8 1340.2 -321Q1345.6 -325.2 1351.4 -328.4Q1357.2 -331.6 1362.4 -332.4Q1373.6 -320 1383.6 -301.4Q1393.6 -282.8 1401.2 -261.4Q1408.8 -240 1413 -217.2Q1417.2 -194.4 1417.2 -173.6Q1417.2 -152.8 1412.6 -130.8Q1408 -108.8 1399.8 -87.8Q1391.6 -66.8 1380.8 -48Q1370 -29.2 1357.4 -14.4Q1344.8 0.4 1331.2 9.8Q1317.6 19.2 1304 21.6Q1276.4 18.4 1261.8 3.8Q1247.2 -10.8 1247.2 -36.4Q1247.2 -50 1251.4 -66Q1255.6 -82 1262.6 -97.8Q1269.6 -113.6 1279 -128.6Q1288.4 -143.6 1299 -155.6Q1309.6 -167.6 1320.4 -176Q1331.2 -184.4 1341.6 -186.8ZM1300.8 5.6Q1314.8 0.8 1328.8 -15.6Q1342.8 -32 1354 -54.2Q1365.2 -76.4 1372.2 -101.8Q1379.2 -127.2 1379.2 -150.8Q1379.2 -157.6 1379.2 -159.2Q1379.2 -160.8 1378.8 -162.4Q1369.2 -158.4 1358.4 -148.8Q1347.6 -139.2 1336.8 -126.6Q1326 -114 1316.4 -99.2Q1306.8 -84.4 1299.2 -69.6Q1291.6 -54.8 1287.2 -41.2Q1282.8 -27.6 1282.8 -17.2Q1282.8 2.8 1300.8 5.6ZM1570.8 -165.6Q1569.2 -140.8 1562 -123Q1554.8 -105.2 1541.4 -91.8Q1528 -78.4 1508.8 -67.6Q1489.6 -56.8 1464 -46.8Q1464 -44.4 1463.8 -41.8Q1463.6 -39.2 1463.6 -36.4Q1463.6 -31.2 1464.4 -25.6Q1465.2 -20 1467.2 -15.2Q1469.2 -10.4 1472.8 -7.4Q1476.4 -4.4 1482 -4.4Q1492.8 -4.4 1503.2 -9.2Q1513.6 -14 1523 -21Q1532.4 -28 1540.6 -36.2Q1548.8 -44.4 1555.2 -51.2Q1559.2 -47.6 1562 -44.4Q1544 -20.4 1522.6 -4.6Q1501.2 11.2 1482 15.6Q1454.4 12.4 1439 -4.6Q1423.6 -21.6 1423.6 -45.6Q1423.6 -62 1428.2 -79Q1432.8 -96 1441 -111.8Q1449.2 -127.6 1460.2 -141.6Q1471.2 -155.6 1483.8 -166Q1496.4 -176.4 1509.8 -182.4Q1523.2 -188.4 1536.4 -188.4Q1554.8 -186 1570.8 -165.6ZM1543.2 -152.4Q1532.4 -150.8 1520.8 -143.6Q1509.2 -136.4 1499 -124.4Q1488.8 -112.4 1480.4 -96.4Q1472 -80.4 1467.2 -62Q1499.2 -78 1520.4 -101.4Q1541.6 -124.8 1543.2 -152.4ZM1713.6 -2.4Q1709.2 4.4 1699.8 8.6Q1690.4 12.8 1682 13.6Q1675.2 5.6 1666.8 -8.2Q1658.4 -22 1650.8 -40.4Q1630.4 -22 1610 -7Q1589.6 8 1572 18.4Q1567.6 17.6 1564.8 13.6Q1562 9.6 1561.6 3.2Q1569.6 -1.2 1580.6 -8.4Q1591.6 -15.6 1603 -24.2Q1614.4 -32.8 1625 -42.2Q1635.6 -51.6 1643.2 -60.4Q1636.4 -76.4 1630.6 -93.4Q1624.8 -110.4 1620.6 -126.2Q1616.4 -142 1614 -155Q1611.6 -168 1611.6 -176Q1611.6 -181.6 1613 -183.4Q1614.4 -185.2 1619.6 -185.2Q1623.6 -185.2 1629.4 -184.4Q1635.2 -183.6 1641.2 -182.4Q1647.2 -181.2 1653.2 -179.8Q1659.2 -178.4 1663.6 -176.8Q1662.8 -172.4 1662.8 -169.2Q1662.8 -166 1662.8 -160Q1662.8 -144.4 1665.4 -128.2Q1668 -112 1674 -93.2Q1690.4 -112 1704.4 -135Q1718.4 -158 1732.8 -190Q1742.8 -188 1750 -184.2Q1757.2 -180.4 1759.2 -176Q1754.8 -157.6 1734.4 -129.6Q1714 -101.6 1682.4 -70Q1688 -54.8 1696 -37.8Q1704 -20.8 1713.6 -2.4Z" /></svg>
  </span>
);

export const pct = (v: number | null | undefined) => (v == null ? '—' : `${v.toLocaleString(LOCALE, { maximumFractionDigits: 1 })}%`);
export const Bar = ({ value, label }: { value: number; label: string }) => (
  <span className={`bar${value >= 1 ? ' full' : ''}`} role="progressbar" aria-label={label} aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${Math.min(1, value) * 100}%` }} /></span>
);
/** "há 3 horas", "ontem"… */
export function relative(ms: number): string {
  const rtf = new Intl.RelativeTimeFormat(LOCALE, { numeric: 'auto' });
  let v = (ms - Date.now()) / 1000;
  for (const [unit, size] of [['second', 60], ['minute', 60], ['hour', 24], ['day', 30], ['month', 12]] as const) {
    if (Math.abs(v) < size) return rtf.format(Math.round(v), unit);
    v /= size;
  }
  return rtf.format(Math.round(v), 'year');
}
export const fullDate = (ms: number) => new Date(ms).toLocaleString(LOCALE, { dateStyle: 'long', timeStyle: 'short' });
export const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** A vez de cada foto: a gta.wiki recusa quem pede muitas ao mesmo tempo. No app, quem organiza a fila é o Rust. */
const AT_ONCE = inApp ? 24 : 6;
let busy = 0;
const line: (() => void)[] = [];
const next = () => { while (busy < AT_ONCE && line.length) { busy++; line.shift()!(); } };
const free = () => { busy--; next(); };
const loaded = new Set<string>();
const TRIES = 6;

/** Uma foto da internet; sem ela (ou sem conexão), mostra a cor do tema. */
export function Photo({ url, alt = '', contain, onClick }: { url?: string | null; alt?: string; contain?: boolean; onClick?(): void }) {
  const box = useRef<HTMLElement>(null);
  const [go, setGo] = useState(() => !!url && loaded.has(url));
  const [small, setSmall] = useState(false);
  const [bad, setBad] = useState(false);
  const tries = useRef(0);
  const release = useRef<(() => void) | null>(null);
  const done = () => { release.current?.(); release.current = null; };
  useEffect(() => { tries.current = 0; setBad(false); setSmall(false); setGo(!!url && loaded.has(url)); }, [url]);
  // entra na fila ao chegar perto da tela; sai dela se a página mudar antes
  useEffect(() => {
    if (!url || go || bad) return;
    let turn: (() => void) | null = null;
    const eye = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      eye.disconnect();
      turn = () => { turn = null; release.current = free; setGo(true); };
      line.push(turn);
      next();
    }, { rootMargin: '400px' });
    eye.observe(box.current!);
    return () => { eye.disconnect(); if (turn) line.splice(line.indexOf(turn), 1); };
  }, [url, go, bad]);
  useEffect(() => done, []);
  // recusada: espera cada vez mais e volta para a fila
  useEffect(() => { if (!bad || tries.current >= TRIES) return; const t = setTimeout(() => setBad(false), Math.min(30, 2 ** ++tries.current) * 1000); return () => clearTimeout(t); }, [bad]);
  const thumb = /\/(640|960|1280)px-/;
  const src = url && (small ? url.replace(thumb, '/360px-') : url);
  // a wiki não aumenta: se o original é menor que a miniatura pedida, vale a menor
  const fail = () => { if (!small && thumb.test(url!)) return setSmall(true); done(); setGo(false); setBad(true); };
  const inner = src && go ? <img src={image(src)} alt={alt} decoding="async" onLoad={() => { loaded.add(url!); done(); }} onError={fail} /> : null;
  const cls = `photo${inner ? '' : ' none'}${contain ? ' contain' : ''}`;
  const hold = (el: HTMLElement | null) => { box.current = el; };
  return onClick && inner ? <button ref={hold} className={cls} onClick={onClick} aria-label={`Ampliar foto${alt ? `: ${alt}` : ''}`}>{inner}</button> : <span ref={hold} className={cls}>{inner}</span>;
}
export const photoOf = (pack: MapPack | null, m?: MapMarker) => (pack?.photos && m?.photo ? pack.photos + m.photo : null);

/** Painel que abre por cima da página; Esc, o X e o fundo fecham. */
export function Sheet({ label, onClose, children }: { label: string; onClose(): void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; d?.showModal(); return () => d?.close(); }, []);
  return (
    <dialog ref={ref} className="sheet" aria-label={label} onCancel={e => { e.preventDefault(); onClose(); }} onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="sheet-in" key={label}><button className="icon-btn sheet-x" aria-label="Fechar" onClick={onClose}><Icon id="close" /></button>{children}</div>
    </dialog>
  );
}

export const Section = ({ title, text, tools, children }: { title: string; text?: string; tools?: ReactNode; children: ReactNode }) => (
  <section className="sect">
    <header><div><h2>{title}</h2>{text && <p>{text}</p>}</div>{tools}</header>
    {children}
  </section>
);
/** Páginas que dividem uma aba da barra. A primeira é a que a barra abre. */
export const AREAS: [PageId, string][][] = [
  [['guia', 'Metas'], ['dicas', 'Dicas']],
  [['armas', 'Armas'], ['carros', 'Carros']],
  [['comunidade', 'Comunidade'], ['mods', 'Mods']],
  [['save', 'Seu save'], ['config', 'Preferências']],
];
export const areaOf = (p: PageId) => AREAS.find(a => a.some(x => x[0] === p));
/** `page`: a página atual, quando ela divide a aba com outra. */
export function PageHead({ title, page, children }: { title: string; page?: PageId; children?: ReactNode }) {
  const { go } = useCodex();
  const area = page && areaOf(page);
  return (
    <>
      {area && <nav className="area-tabs" aria-label="Nesta aba">{area.map(([p, name]) => <button key={p} aria-current={p === page ? 'page' : undefined} onClick={() => go(p)}><Icon id={p === 'config' ? 'settings' : p} />{name}</button>)}</nav>}
      <div className="page-head"><h1>{title}</h1>{children && <p>{children}</p>}</div>
    </>
  );
}
export function Chips<T extends string>({ options, value, onChange, label }: { options: readonly (readonly [T, string])[]; value: T; onChange(v: T): void; label: string }) {
  const row = useRef<HTMLDivElement>(null);
  // no celular a fila rola de lado: a aba aberta fica à vista
  useEffect(() => { const el = row.current!, on = el.querySelector<HTMLElement>('[aria-pressed=true]'); if (on && el.scrollWidth > el.clientWidth) el.scrollLeft = on.offsetLeft - el.offsetLeft - (el.clientWidth - on.offsetWidth) / 2; }, [value]);
  return (
    <div ref={row} className="chips" role="group" aria-label={label}>
      {options.map(([id, name]) => <button key={id} className="chip" aria-pressed={id === value} onClick={() => onChange(id)}>{name}</button>)}
    </div>
  );
}
/** 1.0.0-beta.1 vira "1.0 beta"; 1.0.0-beta.2, "1.0 beta 2". */
export const versionName = (v: string) => v.replace(/^(\d+\.\d+)\.0(?=-|$)/, '$1').replace(/-beta\.(\d+)$/, (_, n: string) => ` beta${n === '1' ? '' : ` ${n}`}`);
