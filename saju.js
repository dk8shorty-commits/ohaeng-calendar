/* 사주 계산 엔진 — 외부 라이브러리 없이 브라우저와 Node에서 똑같이 동작한다.
   - 절기: 태양 겉보기 황경을 직접 계산해 입절 시각을 분 단위로 구한다 (Meeus, Astronomical Algorithms 25장).
   - 출생 시각: 당시 표준시(8:30/9:00)와 서머타임을 되돌리고, 출생지 경도와 균시차로 진태양시를 구한다.
   - 음력: 합삭과 중기로 한국 음력을 계산한다. */
(function (root) {
'use strict';
const R = Math.PI / 180, DAY = 86400000;
const mod = (a, n) => ((a % n) + n) % n;
const STEM = '갑을병정무기경신임계', STEM_H = '甲乙丙丁戊己庚辛壬癸';
const BR = '자축인묘진사오미신유술해', BR_H = '子丑寅卯辰巳午未申酉戌亥';
const ANIMAL = ['쥐','소','호랑이','토끼','용','뱀','말','양','원숭이','닭','개','돼지'];
const EL = ['목','화','토','금','수'], EL_H = ['木','火','土','金','水'];
const STEM_E = [0,0,1,1,2,2,3,3,4,4], BR_E = [4,2,0,0,2,1,1,2,3,3,2,4];
/* 지장간: [천간, 비중] — 여기·중기·정기의 사령 일수(30일 기준) */
const HIDDEN = [
  [[8,10],[9,20]], [[9,9],[7,3],[5,18]], [[4,7],[2,7],[0,16]], [[0,10],[1,20]],
  [[1,9],[9,3],[4,18]], [[4,7],[6,7],[2,16]], [[2,10],[5,9],[3,11]], [[3,9],[1,3],[5,18]],
  [[4,7],[8,7],[6,16]], [[6,10],[7,20]], [[7,9],[3,3],[4,18]], [[4,7],[0,7],[8,16]]
];
const TERMS = ['소한','대한','입춘','우수','경칩','춘분','청명','곡우','입하','소만','망종','하지',
  '소서','대서','입추','처서','백로','추분','한로','상강','입동','소설','대설','동지'];

/* ---------- 시간 ---------- */
const jdFromMs = ms => ms / DAY + 2440587.5;
const msFromJd = jd => (jd - 2440587.5) * DAY;
/* ΔT(초): Espenak & Meeus 다항식 */
function deltaT(y) {
  let t;
  if (y < 1920) { t = y - 1900; return -2.79 + 1.494119*t - 0.0598939*t*t + 0.0061966*t**3 - 0.000197*t**4; }
  if (y < 1941) { t = y - 1920; return 21.20 + 0.84493*t - 0.076100*t*t + 0.0020936*t**3; }
  if (y < 1961) { t = y - 1950; return 29.07 + 0.407*t - t*t/233 + t**3/2547; }
  if (y < 1986) { t = y - 1975; return 45.45 + 1.067*t - t*t/260 - t**3/718; }
  if (y < 2005) { t = y - 2000; return 63.86 + 0.3345*t - 0.060374*t*t + 0.0017275*t**3 + 0.000651814*t**4 + 0.00002373599*t**5; }
  return 69.2 + (y - 2020) * 0.1;
}

/* ---------- 태양 ---------- */
/* VSOP87 지구 황경 주요항 (Meeus 부록 III) */
const L0 = [[175347046,0,0],[3341656,4.6692568,6283.07585],[34894,4.6261,12566.1517],[3497,2.7441,5753.3849],[3418,2.8289,3.5231],[3136,3.6277,77713.7715],[2676,4.4181,7860.4194],[2343,6.1352,3930.2097],[1324,0.7425,11506.7698],[1273,2.0371,529.691],[1199,1.1096,1577.3435],[990,5.233,5884.927],[902,2.045,26.298],[857,3.508,398.149],[780,1.179,5223.694],[753,2.533,5507.553],[505,4.583,18849.228],[492,4.205,775.523],[357,2.92,0.067],[317,5.849,11790.629],[284,1.899,796.298],[271,0.315,10977.079],[243,0.345,5486.778],[206,4.806,2544.314],[205,1.869,5573.143],[202,2.458,6069.777],[156,0.833,213.299],[132,3.411,2942.463],[126,1.083,20.775],[115,0.645,0.98],[103,0.636,4694.003],[102,0.976,15720.839],[102,4.267,7.114],[99,6.21,2146.17],[98,0.68,155.42],[86,5.98,161000.69],[85,1.3,6275.96],[85,3.67,71430.7],[80,1.81,17260.15],[79,3.04,12036.46],[75,1.76,5088.63],[74,3.5,3154.69],[74,4.68,801.82],[70,0.83,9437.76],[62,3.98,8827.39],[61,1.82,7084.9],[57,2.78,6286.6],[56,4.39,14143.5],[56,3.47,6279.55],[52,0.19,12139.55],[52,1.33,1748.02],[51,0.28,5856.48],[49,0.49,1194.45],[41,5.37,8429.24],[41,2.4,19651.05],[39,6.17,10447.39],[37,6.04,10213.29],[37,2.57,1059.38],[36,1.71,2352.87],[36,1.78,6812.77],[33,0.59,17789.85],[30,0.44,83996.85],[30,2.74,1349.87],[25,3.16,4690.48]];
const L1 = [[628331966747,0,0],[206059,2.678235,6283.07585],[4303,2.6351,12566.1517],[425,1.59,3.523],[119,5.796,26.298],[109,2.966,1577.344],[93,2.59,18849.23],[72,1.14,529.69],[68,1.87,398.15],[67,4.41,5507.55],[59,2.89,5223.69],[56,2.17,155.42],[45,0.4,796.3],[36,0.47,775.52],[29,2.65,7.11],[21,5.34,0.98],[19,1.85,5486.78],[19,4.97,213.3],[17,2.99,6275.96],[16,0.03,2544.31]];
const L2 = [[52919,0,0],[8720,1.0721,6283.0758],[309,0.867,12566.152],[27,0.05,3.52],[16,5.19,26.3],[16,3.68,155.42],[10,0.76,18849.23]];
const L3 = [[289,5.844,6283.076],[35,0,0],[17,5.49,12566.15]];
const ser = (a, t) => { let s = 0; for (const [A, B, C] of a) s += A * Math.cos(B + C * t); return s; };
function nutation(T) {
  const O = (125.04452 - 1934.136261*T) * R, Ls = (280.4665 + 36000.7698*T) * R, Lm = (218.3165 + 481267.8813*T) * R;
  return { psi: (-17.20*Math.sin(O) - 1.32*Math.sin(2*Ls) - 0.23*Math.sin(2*Lm) + 0.21*Math.sin(2*O)) / 3600,
           eps: (9.20*Math.cos(O) + 0.57*Math.cos(2*Ls) + 0.10*Math.cos(2*Lm) - 0.09*Math.cos(2*O)) / 3600 };
}
/* 겉보기 황경(도), jde = 역학시 */
function sunLon(jde) {
  const t = (jde - 2451545) / 365250, T = t * 10;
  const L = (ser(L0,t) + ser(L1,t)*t + ser(L2,t)*t*t + ser(L3,t)*t**3) / 1e8;
  const M = (357.52911 + 35999.05029*T) * R, e = 0.016708634 - 0.000042037*T;
  const r = 1.000001018*(1 - e*e) / (1 + e*Math.cos(M + (1.914602*Math.sin(M) + 0.019993*Math.sin(2*M))*R));
  return mod(L / R + 180 - 0.09033/3600 + nutation(T).psi - 20.4898/3600/r, 360);
}
/* 균시차(분) */
function eqTime(jde) {
  const T = (jde - 2451545) / 36525, n = nutation(T), lam = sunLon(jde) * R;
  const eps = (23.4392911 - 0.0130042*T + n.eps) * R;
  const ra = Math.atan2(Math.cos(eps)*Math.sin(lam), Math.cos(lam)) / R;
  const l0 = mod(280.4664567 + 360007.6982779*T/10 + 0.03032028*(T/10)**2, 360);
  return (mod(l0 - 0.0057183 - ra + n.psi*Math.cos(eps) + 180, 360) - 180) * 4;
}
/* y년의 k번째 절기(0=소한 … 23=동지) 시각, UTC ms */
const termCache = new Map();
function termMs(y, k) {
  const key = y * 24 + k; if (termCache.has(key)) return termCache.get(key);
  const target = mod(285 + 15*k, 360);
  let jde = jdFromMs(Date.UTC(y, 0, 5.8)) + k * 15.2184;
  for (let i = 0; i < 8; i++) {
    const d = mod(target - sunLon(jde) + 180, 360) - 180; jde += d * 365.2422 / 360;
    if (Math.abs(d) < 1e-7) break;
  }
  const ms = msFromJd(jde) - deltaT(y + k/24) * 1000; termCache.set(key, ms); return ms;
}

/* ---------- 달 (합삭) Meeus 49장 ---------- */
function newMoonMs(k) {
  const T = k / 1236.85, E = 1 - 0.002516*T - 0.0000074*T*T;
  let j = 2451550.09766 + 29.530588861*k + 0.00015437*T*T - 0.00000015*T**3;
  const M = (2.5534 + 29.1053567*k - 0.0000014*T*T)*R, m = (201.5643 + 385.81693528*k + 0.0107582*T*T)*R,
        F = (160.7108 + 390.67050284*k - 0.0016118*T*T)*R, O = (124.7746 - 1.56375588*k + 0.0020672*T*T)*R, s = Math.sin;
  j += -0.4072*s(m) + 0.17241*E*s(M) + 0.01608*s(2*m) + 0.01039*s(2*F) + 0.00739*E*s(m-M) - 0.00514*E*s(m+M) + 0.00208*E*E*s(2*M)
    - 0.00111*s(m-2*F) - 0.00057*s(m+2*F) + 0.00056*E*s(2*m+M) - 0.00042*s(3*m) + 0.00042*E*s(M+2*F) + 0.00038*E*s(M-2*F)
    - 0.00024*E*s(2*m-M) - 0.00017*s(O) - 0.00007*s(m+2*M) + 0.00004*s(2*m-2*F) + 0.00004*s(3*M) + 0.00003*s(m+M-2*F)
    + 0.00003*s(2*m+2*F) - 0.00003*s(m+M+2*F) + 0.00003*s(m-M+2*F) - 0.00002*s(m-M-2*F) - 0.00002*s(3*m+M) + 0.00002*s(4*m);
  const A = [[299.77,0.107408,325],[251.88,0.016321,165],[251.83,26.651886,164],[349.42,36.412478,126],[84.66,18.206239,110],[141.74,53.303771,62],[207.14,2.453732,60],[154.84,7.30686,56],[34.52,27.261239,47],[207.19,0.121824,42],[291.34,1.844379,40],[161.72,24.198154,37],[239.56,25.513099,35],[331.55,3.592518,23]];
  A.forEach(([a,b,c], i) => { j += c*1e-6*s((a + b*k - (i ? 0 : 0.009173*T*T))*R); });
  const y = 2000 + k/12.3685; return msFromJd(j) - deltaT(y)*1000;
}

/* ---------- 한국 표준시 ---------- */
/* [UTC 시작 ms, 표준 오프셋(분), 서머타임(분)] — IANA tzdata Asia/Seoul에서 뽑은 표를 build가 채운다 */
const TZ = /*TZ*/[[-100000000000000,540,0],[-681210000000,540,60],[-672228000000,540,0],[-654771600000,540,60],[-640864800000,540,0],[-623408400000,540,60],[-609415200000,540,0],[-588848400000,540,60],[-577965600000,540,0],[-498128400000,510,0],[-462702600000,510,60],[-451733400000,510,0],[-429784200000,510,60],[-418296600000,510,0],[-399544200000,510,60],[-387451800000,510,0],[-368094600000,510,60],[-356002200000,510,0],[-336645000000,510,60],[-324552600000,510,0],[-305195400000,510,60],[-293103000000,510,0],[-264933000000,540,0],[547578000000,540,60],[560883600000,540,0],[579027600000,540,60],[592333200000,540,0]]/*TZ*/;
const tzAt = utc => { let r = TZ[0]; for (const z of TZ) { if (z[0] <= utc) r = z; else break; } return r; };
/* 시계에 찍힌 시각 → UTC. 겹치는 시각(서머타임 종료)은 앞의 것, 없는 시각은 valid:false */
function clockToUtc(wall) {
  for (const z of TZ) {
    const u = wall - (z[1] + z[2]) * 60000;
    if (tzAt(u) === z) return { utc: u, std: z[1], dst: z[2], valid: true };
  }
  const z = tzAt(wall - 540*60000); return { utc: wall - (z[1]+z[2])*60000, std: z[1], dst: z[2], valid: false };
}

/* ---------- 음력 ---------- */
/* 날짜 경계는 당시 표준시(서머타임 제외). 날짜는 1970-01-01부터의 일수로 다룬다 */
const dayNo = ms => Math.floor((ms + tzAt(ms)[1]*60000) / DAY);
const lunarCache = new Map();
function lunarYear(y) { /* 전년 동지가 든 달(11월)부터 올해 동지 전까지 */
  if (lunarCache.has(y)) return lunarCache.get(y);
  const w0 = dayNo(termMs(y-1, 23)), w1 = dayNo(termMs(y, 23));
  let k = Math.floor((jdFromMs(termMs(y-1, 23)) - 2451550.1) / 29.530588861) + 2;
  while (dayNo(newMoonMs(k)) > w0) k--;
  const nm = []; for (let i = 0; i < 15; i++) nm.push(dayNo(newMoonMs(k+i)));
  let n = 0; while (nm[n+1] <= w1) n++;
  const mid = []; for (let i = 0; i < 12; i++) { const q = 23 + 2*i; mid.push(dayNo(termMs(y - 1 + Math.floor(q/24), q % 24))); }
  const out = []; let num = 11, leapUsed = n !== 13, seen = false;
  for (let i = 0; i < n; i++) {
    const has = mid.some(d => d >= nm[i] && d < nm[i+1]);
    let leap = false;
    if (i > 0) { if (!has && !leapUsed) { leap = true; leapUsed = true; } else num = num % 12 + 1; }
    out.push({ m: num, leap, start: nm[i], len: nm[i+1]-nm[i], y: (seen = seen || num === 1) ? y : y-1 });
  }
  lunarCache.set(y, out); return out;
}
function lunarMonths(y) { return [...lunarYear(y), ...lunarYear(y+1)].filter(o => o.y === y); }
function lunarToSolar(y, m, d, leap) {
  const o = lunarMonths(y).find(o => o.m === m && o.leap === !!leap);
  if (!o || d < 1 || d > o.len) return null;
  const t = new Date((o.start + d - 1) * DAY); return { y: t.getUTCFullYear(), m: t.getUTCMonth()+1, d: t.getUTCDate() };
}
function solarToLunar(y, m, d) {
  const n = Date.UTC(y, m-1, d) / DAY;
  for (const o of [...lunarYear(y), ...lunarYear(y+1)]) if (n >= o.start && n < o.start + o.len) return { y: o.y, m: o.m, d: n - o.start + 1, leap: o.leap, len: o.len };
  return null;
}
const leapMonth = y => { const o = lunarMonths(y).find(o => o.leap); return o ? o.m : 0; };

/* ---------- 네 기둥 ---------- */
const tenGod = (d, s) => { const a = STEM_E[d], b = STEM_E[s], same = d % 2 === s % 2, k = mod(b - a, 5);
  return [['비견','겁재'],['식신','상관'],['편재','정재'],['편관','정관'],['편인','정인']][k][same ? 0 : 1]; };

/* in: {y,m,d,hh,mi, unknown, lon, solarTime, late}
   late=true: 23시부터 다음 날 일주(정자시), false: 자정에 일주가 바뀜(야자시) */
function calc(p) {
  const wall = Date.UTC(p.y, p.m-1, p.d, p.unknown ? 12 : p.hh, p.unknown ? 0 : p.mi || 0);
  const c = clockToUtc(wall), jde = jdFromMs(c.utc) + deltaT(p.y)/86400;
  const lonMin = p.solarTime === false ? 0 : p.lon*4 - c.std, eot = p.solarTime === false ? 0 : eqTime(jde);
  /* 진태양시: 서머타임을 빼고 경도차와 균시차를 더한다 */
  const sun = wall - c.dst*60000 + (lonMin + eot)*60000;
  /* 연주·월주: 입절 '순간'과 출생 순간을 UTC로 비교 */
  const lam = sunLon(jde), utc = c.utc;
  const ipchun = termMs(p.y, 2), sy = utc < ipchun ? p.y-1 : p.y;
  let idx = -1, tStart = 0, tEnd = 0; /* 직전 절(節)과 다음 절 */
  for (let i = -1; i < 13; i++) { const yy = p.y + Math.floor(i*2/24), kk = mod(i*2, 24), a = termMs(yy, kk);
    const ny = p.y + Math.floor((i+1)*2/24), nk = mod((i+1)*2, 24), b = termMs(ny, nk);
    if (utc >= a && utc < b) { idx = kk/2; tStart = a; tEnd = b; break; } }
  const mb = mod(idx + 1, 12), mo = mod(mb - 2, 12);
  const yi = mod(sy - 4, 60), ys = yi % 10, yb = yi % 12, ms = mod((ys % 5)*2 + 2 + mo, 10);
  /* 일주: 1970-01-01 = 신사(17) */
  const base = p.unknown ? Date.UTC(p.y, p.m-1, p.d) : sun;
  const h = mod(sun, DAY) / 3600000;
  const dn = Math.floor(base / DAY) + (!p.unknown && p.late && h >= 23 ? 1 : 0);
  const di = mod(dn + 17, 60), ds = di % 10, db = di % 12;
  const pil = [{ s: ys, b: yb }, { s: ms, b: mb }, { s: ds, b: db }];
  if (!p.unknown) { const hb = Math.floor((h + 1) / 2) % 12;
    /* 야자시: 일주는 그대로, 시간(時干)은 다음 날 기준 */
    const hs = !p.late && h >= 23 ? mod(ds + 1, 10) : ds; pil.push({ s: mod((hs % 5)*2 + hb, 10), b: hb }); }
  /* 오행 세력: 천간 1, 지지는 지장간 비율로 나누고 월지는 계절이라 2.5배 */
  const cnt = [0,0,0,0,0], pow = [0,0,0,0,0];
  pil.forEach((q, i) => { cnt[STEM_E[q.s]]++; cnt[BR_E[q.b]]++; pow[STEM_E[q.s]] += 1;
    const w = i === 1 ? 2.5 : i === 2 ? 1.2 : 1; HIDDEN[q.b].forEach(([s, n]) => { pow[STEM_E[s]] += w*n/30; }); });
  const tot = pow.reduce((a, b) => a + b, 0), pct = pow.map(v => v / tot * 100);
  /* 신강·신약과 용신(억부): 일간을 돕는 기운(비겁+인성)의 비율로 본다 */
  const me = STEM_E[ds], el = k => mod(me + k, 5), help = pct[me] + pct[el(4)];
  const strong = help >= 50, cold = [11,0,1].includes(mb), hot = [5,6,7].includes(mb);
  const cand = strong ? [el(1), el(2), el(3)] : [el(4), me];
  let use = cand.slice().sort((a, b) => pct[a] - pct[b])[0], why = '억부';
  /* 조후: 한겨울·한여름 생이고 화·수가 약하면 온도를 먼저 맞춘다 */
  if (cold && pct[1] < 12) { use = 1; why = '조후'; } else if (hot && pct[4] < 12) { use = 4; why = '조후'; }
  const sup = mod(use + 4, 5);
  const near = Math.min(utc - tStart, tEnd - utc) / 3600000, edge = p.unknown ? 24 : 0.5;
  const toHour = h => { const x = mod(h + 1, 2); return Math.min(x, 2 - x) * 60; };
  return { pil, cnt, pct, me, strong, help, use, sup, why, hidden: pil.map(q => HIDDEN[q.b]),
    gods: pil.map((q, i) => [i === 2 ? '일간' : tenGod(ds, q.s), tenGod(ds, HIDDEN[q.b][HIDDEN[q.b].length-1][0])]),
    utc, time: { std: c.std, dst: c.dst, lonMin, eot, sun, valid: c.valid },
    term: { name: TERMS[idx*2], at: tStart, next: TERMS[mod(idx*2+2, 24)], nextAt: tEnd, nearHours: near, risky: near < edge },
    hourEdgeMin: p.unknown ? null : toHour(h), lunar: solarToLunar(p.y, p.m, p.d), animal: ANIMAL[yb], sunLon: lam };
}
/* 대운: 양남음녀는 순행, 음남양녀는 역행. 절기까지 3일을 1년으로 본다 */
function daeun(r, male, birthUtc) {
  const fwd = (r.pil[0].s % 2 === 0) === male, d = (fwd ? r.term.nextAt - birthUtc : birthUtc - r.term.at) / DAY;
  const start = Math.max(1, Math.round(d / 3)), m = r.pil[1], out = [];
  for (let i = 1; i <= 9; i++) { const k = fwd ? i : -i; out.push({ age: start + (i-1)*10, s: mod(m.s + k, 10), b: mod(m.b + k, 12) }); }
  return { fwd, start, list: out };
}
/* 신살: 일지 삼합 기준 역마·도화·화개, 일간 기준 천을귀인, 일주 기준 공망 */
const TRI = [[2,9,4],[11,6,1],[8,3,10],[5,0,7]];
const NOBLE = [[1,7],[0,8],[11,9],[11,9],[1,7],[0,8],[1,7],[2,6],[3,5],[3,5]];
function sinsal(r) {
  const d = r.pil[2], [ym, dh, hg] = TRI[d.b % 4], b0 = mod(d.b - d.s, 12), gm = [mod(b0-2, 12), mod(b0-1, 12)], out = [];
  const at = f => r.pil.map((q, i) => f(q.b, i) ? '연월일시'[i] : '').join('');
  const add = (n, f) => { const w = at(f); if (w) out.push({ name: n, at: w }); };
  add('천을귀인', b => NOBLE[d.s].includes(b)); add('역마', b => b === ym); add('도화', b => b === dh); add('화개', b => b === hg);
  add('공망', (b, i) => i !== 2 && gm.includes(b)); return out;
}
/* 어느 날의 일진 */
const dayPillar = (y, m, d) => { const i = mod(Date.UTC(y, m-1, d)/DAY + 17, 60); return { s: i % 10, b: i % 12 }; };

const api = { calc, daeun, sinsal, termMs, newMoonMs, sunLon, eqTime, lunarToSolar, solarToLunar, lunarMonths, leapMonth, dayPillar, clockToUtc, tzAt, tenGod, deltaT,
  STEM, STEM_H, BR, BR_H, EL, EL_H, STEM_E, BR_E, ANIMAL, TERMS, HIDDEN, TZ };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Saju = api;
})(typeof self !== 'undefined' ? self : this);
