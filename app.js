/* 이번 주 오행 달력 — 사주 엔진(saju.js)을 기기 안에서만 돌린다. 생년월일은 어디로도 보내거나 저장하지 않는다. */
(function () {
'use strict';
const S = window.Saju;
const $ = id => document.getElementById(id);

/* 오행 다섯: 이름, 산책 방향, 생활 시간대, 색 */
const EL_INFO = [
  { name: '목', dir: '동쪽', hour: '오전 7~9시', color: '#3f7d4e' },
  { name: '화', dir: '남쪽', hour: '오전 9시~오후 1시', color: '#c8472f' },
  { name: '토', dir: '가까운 동네 한 바퀴', hour: '오후 1~3시', color: '#a97c22' },
  { name: '금', dir: '서쪽', hour: '오후 3~7시', color: '#676c71' },
  { name: '수', dir: '북쪽', hour: '저녁 7~9시', color: '#2f5b86' },
];

/* 십성 10가지: 키워드 + 한 줄 3개(주마다 돌려 쓴다). 좋고 나쁨·점수는 쓰지 않는다. */
const REL = {
  '비견': { kw: '내 속도', lines: [
    '내 속도와 비슷한 결이 흐르는 날이에요. 정하기 전에 기준만 한 번 확인해 보세요.',
    '같은 결의 기운이 겹쳐요. 혼자 밀고 나가기 전에 한 번 더 물어보면 더 좋아요.',
    '나와 같은 기운이 두 번 서는 날. 내 페이스는 좋으니 양보만 살짝 챙기면 돼요.'] },
  '겁재': { kw: '겨루는 기운', lines: [
    '옆에서 기운이 겨루는 날이에요. 순서를 정해 두면 마음이 편해져요.',
    '의욕이 앞서기 쉬운 날. 충동 지출과 말다툼만 한 템포 멈춰 보세요.',
    '경쟁의 결이 도는 날. 남과 견주기보다 내 할 일에 집중해 보세요.'] },
  '식신': { kw: '표현이 풀리는 날', lines: [
    '말과 아이디어가 잘 풀리는 날이에요. 떠오른 생각을 메모해 보세요.',
    '표현이 술술 나오는 결. 글 쓰기, 수다, 맛있는 한 끼가 잘 맞아요.',
    '편안히 밖으로 내보내는 날. 무리만 하지 않으면 흐름이 부드러워요.'] },
  '상관': { kw: '톡톡 튀는 기운', lines: [
    '기운이 세게 뻗는 날. 말이 앞서기 쉬우니 한 박자 쉬고 말해요.',
    '표현이 조금 과해질 수 있는 날. 새 아이디어에는 좋고 윗사람과의 말은 조심해요.',
    '톡톡 튀는 결이 도는 날. 바꾸고 싶은 게 보이면 작게 하나만 해 보세요.'] },
  '편재': { kw: '바깥을 넓히는 날', lines: [
    '바깥으로 기회를 보기 좋은 날. 작은 지출은 기록해 두면 든든해요.',
    '넓게 쓰고 넓게 만나는 결. 사람을 만나 이야기 나누기 좋아요.',
    '기회가 오가는 날. 큰 결정은 내일 아침과 견주어 보세요.'] },
  '정재': { kw: '차곡차곡 쌓는 날', lines: [
    '숫자와 약속을 차분히 정리하기 좋은 날이에요. 지출을 점검해 보세요.',
    '꼼꼼한 결이 도는 날. 미뤄 둔 실무 하나를 끝내면 남는 게 있어요.',
    '한결같은 날. 해야 할 일을 차례대로 해 두기 좋아요.'] },
  '편관': { kw: '긴장이 세우는 날', lines: [
    '기운이 나를 누르는 날. 긴장으로 느껴질 수 있으니 일정에 여유를 둬요.',
    '압박의 결이 도는 날. 해야 할 일 하나만 골라 해내면 오히려 뿌듯해요.',
    '단단해지는 날. 새 결정보다 정리와 버티기가 잘 맞아요.'] },
  '정관': { kw: '규칙이 맞는 날', lines: [
    '규칙과 일정에 맞추면 편해지는 날. 마감과 서류를 먼저 챙겨 보세요.',
    '질서가 잡히는 결. 미뤄 둔 제출·예약 확인이 잘 풀려요.',
    '예의가 힘이 되는 날. 격식 있는 자리와 공적인 일이 잘 맞아요.'] },
  '편인': { kw: '안으로 파고드는 날', lines: [
    '혼자 생각을 정리하기 좋은 날. 새 정보는 받아들이되 결론은 하루 미뤄도 돼요.',
    '생각이 많아지는 결. 산책이나 정리로 머리를 흘려보내요.',
    '직관이 밝아지는 날. 공부하거나 혼자 살펴보는 일이 잘 맞아요.'] },
  '정인': { kw: '받쳐 주는 기운', lines: [
    '나를 도우는 기운이 들어오는 날. 배움과 조언이 잘 맞아요.',
    '받쳐 주는 결. 많이 움직이기보다 채우고 쉬어 가기 좋아요.',
    '포근한 날. 미뤄 둔 공부나 독서가 잘 풀려요.'] },
};
const WD = ['일', '월', '화', '수', '목', '금', '토'];
/* 시진 12개: 가운데 시각으로 계산한다 (자시는 00:30) */
const SINJI = [
  { name: '자시', range: '밤 11시~새벽 1시', hh: 0, mi: 30 },
  { name: '축시', range: '새벽 1~3시', hh: 2, mi: 0 },
  { name: '인시', range: '새벽 3~5시', hh: 4, mi: 0 },
  { name: '묘시', range: '아침 5~7시', hh: 6, mi: 0 },
  { name: '진시', range: '아침 7~9시', hh: 8, mi: 0 },
  { name: '사시', range: '오전 9~11시', hh: 10, mi: 0 },
  { name: '오시', range: '오전 11시~오후 1시', hh: 12, mi: 0 },
  { name: '미시', range: '오후 1~3시', hh: 14, mi: 0 },
  { name: '신시', range: '오후 3~5시', hh: 16, mi: 0 },
  { name: '유시', range: '오후 5~7시', hh: 18, mi: 0 },
  { name: '술시', range: '저녁 7~9시', hh: 20, mi: 0 },
  { name: '해시', range: '밤 9~11시', hh: 22, mi: 0 },
];
const NOTICE = '이 기기에서 계산했고, 설명 문장은 AI의 도움을 받아 미리 썼어요. 재미로 보는 참고용이며 결과를 보장하지 않아요. 건강·법률·투자처럼 중요한 결정의 근거로 쓰지 마세요.';
const PUBLIC_BASE_URL = 'https://dk8shorty-commits.github.io/ohaeng-calendar/';

let cal = 'solar';
let state = null; // 마지막 계산 결과(메모리에만)
let targetWeekMon = null; // ?w=YYYY-Www 로 들어왔을 때 고정된 주(월요일)
let incomingSrc = ''; // ?src= 유입 출처 (영숫자·-·_ 만 허용)

function show(id) {
  ['scr-home', 'scr-input', 'scr-result', 'scr-plus', 'scr-thanks', 'scr-minor'].forEach(s => { $(s).hidden = (s !== id); });
  window.scrollTo(0, 0);
}

/* ---------- 주간 달력 & 개인정보 없는 공유 URL (?w, ?src) ---------- */
function startOfWeek(base) {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  const back = (d.getDay() + 6) % 7; // 월요일 시작
  d.setDate(d.getDate() - back);
  return d;
}
function isoWeekKey(date) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}
function parseIsoWeekKey(raw) {
  if (!raw || !/^(\d{4})-W(0[1-9]|[1-4]\d|5[0-3])$/.test(raw)) return null;
  const [, ys, ws] = raw.match(/^(\d{4})-W(\d{2})$/);
  const y = +ys, w = +ws;
  if (y < 2000 || y > 2100) return null;
  const jan4 = new Date(Date.UTC(y, 0, 4));
  const jan4Day = jan4.getUTCDay() || 7;
  const monUtc = new Date(jan4);
  monUtc.setUTCDate(jan4.getUTCDate() - jan4Day + 1 + (w - 1) * 7);
  const mon = new Date(monUtc.getUTCFullYear(), monUtc.getUTCMonth(), monUtc.getUTCDate());
  // 53주차가 실제로 없는 해는 거부
  return isoWeekKey(mon) === `${ys}-W${ws}` ? mon : null;
}
function sanitizeSrc(raw) {
  if (!raw) return '';
  const s = String(raw).trim().toLowerCase();
  return /^[a-z0-9_-]{1,24}$/.test(s) ? s : '';
}
function readShareParams() {
  try {
    const q = new URLSearchParams(window.location.search || '');
    targetWeekMon = parseIsoWeekKey(q.get('w'));
    incomingSrc = sanitizeSrc(q.get('src'));
  } catch (_) {
    targetWeekMon = null;
    incomingSrc = '';
  }
}
function buildShareUrl(monDate) {
  const wk = isoWeekKey(monDate);
  const params = new URLSearchParams();
  params.set('w', wk);
  params.set('src', 'share');
  return `${PUBLIC_BASE_URL}?${params.toString()}`;
}
function activeBaseDate() {
  const today = new Date();
  if (!targetWeekMon) return today;
  const todayMon = startOfWeek(today);
  if (todayMon.toDateString() === targetWeekMon.toDateString()) return today;
  return new Date(targetWeekMon.getFullYear(), targetWeekMon.getMonth(), targetWeekMon.getDate());
}
function weekDays(base) {
  const mon = startOfWeek(base);
  return Array.from({ length: 7 }, (_, i) => { const d = new Date(mon); d.setDate(mon.getDate() + i); return d; });
}
function weekVariant(mon) {
  const k = Math.floor(Date.UTC(mon.getFullYear(), mon.getMonth(), mon.getDate()) / (7 * 86400000));
  return ((k % 3) + 3) % 3;
}
function pad2(n) { return String(n).padStart(2, '0'); }
function fmtShort(d) { return `${pad2(d.getMonth() + 1)}.${pad2(d.getDate())}`; }

/* 방향·시간 규칙: 용신(토면 희신) 기준, 그날 일진 오행이 용신·희신이면 그 방향으로 바꾼다 */
function dirIndex(r, dayEl) {
  let base = r.use;
  if (base === 2 && r.sup !== 2) base = r.sup;
  const swapped = (dayEl === r.use || dayEl === r.sup) ? dayEl : base;
  return { dirEl: swapped, hourEl: swapped };
}

function buildWeek(myStem, r, base) {
  const days = weekDays(base);
  const v = weekVariant(startOfWeek(base));
  const realTodayStr = new Date().toDateString();
  return days.map(d => {
    const dp = S.dayPillar(d.getFullYear(), d.getMonth() + 1, d.getDate());
    const rel = S.tenGod(myStem, dp.s);
    const el = S.STEM_E[dp.s];
    const isToday = d.toDateString() === realTodayStr;
    return { date: d, rel, el, kw: REL[rel].kw, line: REL[rel].lines[v], isToday,
      dir: dirIndex(r, el).dirEl };
  });
}

/* ---------- 첫 화면 예시 ---------- */
function renderSample() {
  const sample = [
    { wd: '월', rel: '정관', el: 3, line: '규칙과 일정에 맞추면 편해지는 날. 마감과 서류를 먼저 챙겨 보세요.' },
    { wd: '화', rel: '편인', el: 3, line: '혼자 생각을 정리하기 좋은 날. 새 정보는 받아들이되 결론은 하루 미뤄도 돼요.' },
    { wd: '수', rel: '식신', el: 4, line: '말과 아이디어가 잘 풀리는 날이에요. 떠오른 생각을 메모해 보세요.' },
    { wd: '목', rel: '정재', el: 4, line: '숫자와 약속을 차분히 정리하기 좋은 날이에요. 지출을 점검해 보세요.' },
    { wd: '금', rel: '비견', el: 0, line: '내 속도와 비슷한 결이 흐르는 날이에요. 정하기 전에 기준만 한 번 확인해 보세요.' },
    { wd: '토', rel: '정인', el: 0, line: '나를 도우는 기운이 들어오는 날. 배움과 조언이 잘 맞아요.' },
    { wd: '일', rel: '상관', el: 2, line: '기운이 세게 뻗는 날. 말이 앞서기 쉬우니 한 박자 쉬고 말해요.' },
  ];
  $('sampleDays').innerHTML = sample.map(s => `
    <li class="day">
      <div class="date"><b>${s.wd}</b></div>
      <div class="body"><span class="rel"><strong>${s.rel}</strong> · ${REL[s.rel].kw}</span><div class="line">${s.line}</div></div>
      <span class="dot" style="background:${EL_INFO[s.el].color}">${EL_INFO[s.el].name}</span>
    </li>`).join('');
  if (targetWeekMon) {
    const wk = isoWeekKey(targetWeekMon);
    const sun = new Date(targetWeekMon); sun.setDate(targetWeekMon.getDate() + 6);
    $('sampleRange').textContent = `예시 · ${wk} (${fmtShort(targetWeekMon)} – ${fmtShort(sun)})`;
  }
}

/* ---------- 입력 ---------- */
function setCal(v) {
  cal = v;
  $('calSolar').setAttribute('aria-pressed', String(v === 'solar'));
  $('calLunar').setAttribute('aria-pressed', String(v === 'lunar'));
  $('leapRow').hidden = (v !== 'lunar');
}
function syncUnknown() {
  $('bt').disabled = $('bunknown').checked;
}
function resetForm() {
  $('birthForm').reset();
  $('bunknown').checked = true;
  setCal('solar');
  syncUnknown();
  $('formErr').textContent = '';
}

function validDate(y, m, d) {
  const t = new Date(y, m - 1, d);
  return t.getFullYear() === y && t.getMonth() === m - 1 && t.getDate() === d;
}

function collect() {
  const y = +$('by').value, m = +$('bm').value, d = +$('bd').value;
  const unknown = $('bunknown').checked;
  let hh = 12, mi = 0, sinjiName = '';
  if (!unknown) {
    const i = +$('bt').value;
    if (SINJI[i]) { hh = SINJI[i].hh; mi = SINJI[i].mi; sinjiName = SINJI[i].name; }
  }
  if (!$('by').value || !$('bm').value || !$('bd').value) return { err: '생년월일을 모두 넣어 주세요.' };
  if (y < 1900 || y > 2100) return { err: '생년은 1900~2100 사이로 넣어 주세요.' };
  if (m < 1 || m > 12 || d < 1 || d > 31) return { err: '월과 날을 다시 확인해 주세요.' };
  let sy = y, sm = m, sd = d, lunar = false;
  if (cal === 'lunar') {
    lunar = true;
    const s = S.lunarToSolar(y, m, d, $('bleap').checked);
    if (!s) return { err: '그 음력 날짜는 없어요. 윤달 여부와 날짜를 확인해 주세요.' };
    sy = s.y; sm = s.m; sd = s.d;
  } else if (!validDate(y, m, d)) {
    return { err: '그 날짜는 없어요. 다시 확인해 주세요.' };
  }
  if (!$('bage').checked) return { err: '만 14세 이상 확인에 체크해 주세요.', minor: false };
  const now = new Date();
  const fourteen = new Date(now.getFullYear() - 14, now.getMonth(), now.getDate());
  if (new Date(sy, sm - 1, sd) > fourteen) return { minor: true };
  return { sy, sm, sd, y, m, d, lunar, hh, mi, unknown, sinjiName };
}

function submit(e) {
  e.preventDefault();
  const b = collect();
  if (b.minor) { show('scr-minor'); return; }
  if (b.err) { $('formErr').textContent = b.err; return; }
  $('formErr').textContent = '';
  const r = S.calc({ y: b.sy, m: b.sm, d: b.sd, hh: b.hh, mi: b.mi, unknown: b.unknown, lon: 127.5, solarTime: false, late: false });
  state = { b, r, myStem: r.pil[2].s, me: S.STEM_E[r.pil[2].s], base: activeBaseDate() };
  renderResult();
  show('scr-result');
}

/* ---------- 결과 ---------- */
function renderResult() {
  const { b, r, myStem, me, base } = state;
  const week = buildWeek(myStem, r, base);
  const mon = week[0].date, sun = week[6].date;
  const wkKey = isoWeekKey(mon);
  const hasToday = week.some(w => w.isToday);
  $('rRange').textContent = `${fmtShort(mon)} – ${fmtShort(sun)} · ${wkKey}`;
  $('rTodayBadge').textContent = hasToday ? '오늘' : (incomingSrc ? '공유 주간' : wkKey);
  $('shareMsg').textContent = '';
  $('shareBox').hidden = true;
  $('shareUrlInput').value = buildShareUrl(mon);
  $('meRow').innerHTML = `<span class="el"><span style="background:${EL_INFO[me].color}"></span>${EL_INFO[me].name} 일간 · ${S.STEM[myStem]}(${S.STEM_H[myStem]})</span>` +
    `<span class="fine">${b.lunar ? `음력 ${b.m}.${b.d} → 양력 ${b.sy}.${pad2(b.sm)}.${pad2(b.sd)}` : `${b.sy}.${pad2(b.sm)}.${pad2(b.sd)}`}${b.unknown ? ' · 시각 모름' : ' · ' + b.sinjiName}</span>`;

  $('weekDays').innerHTML = week.map(w => `
    <li class="day${w.isToday ? ' today' : ''}">
      <div class="date"><b>${w.date.getDate()}</b>${WD[w.date.getDay()]}</div>
      <div class="body"><span class="rel"><strong>${w.rel}</strong> · ${w.kw}</span><div class="line">${w.line}</div></div>
      <span class="dot" style="background:${EL_INFO[w.el].color}">${EL_INFO[w.el].name}</span>
    </li>`).join('');

  const today = week.find(w => w.isToday) || week[0];
  const dayLabel = hasToday ? '오늘' : '월요일';
  const dEl = today.dir;
  $('todayChips').innerHTML =
    `<span class="chip">${dayLabel} 산책 방향 · <b>${EL_INFO[dEl].dir}</b></span>` +
    `<span class="chip">어울리는 시간 · <b>${EL_INFO[dEl].hour}</b></span>`;

  $('rNote').textContent = b.unknown
    ? '시각을 넣지 않아 시주를 뺐어요. 방향과 시간은 참고로만 봐 주세요. 방향은 지금 있는 곳을 기준으로 한 산책 제안이에요.'
    : '방향과 시간은 지금 있는 곳을 기준으로 한 산책 제안이에요.';
  $('rBasis').textContent = '시각은 시진(2시간) 가운데 시각으로 계산했어요. 절기와 음력은 천문 계산으로, 일주는 자정에 바뀌는 기준(야자시)으로 계산해요. 일간과 그날 천간의 관계만 본 가벼운 달력이에요.';
  $('rNotice').textContent = NOTICE;

  renderCard({ b, r, myStem, me, week, today, dayLabel });
}

/* ---------- 공유 카드 그리기 (1080×1350, 생년월일 없음) ---------- */
/* 화면(style.css)의 밝은 색과 맞춘 카드 전용 색. el은 목·화·토·금·수 순서로 [바탕, 글자] */
const CARD = {
  paper: '#f4eee0', sheet: '#fffdf7', wash: '#f8f2e5', ink: '#24211d', soft: '#474239', muted: '#696054',
  line: '#ddd3c0', bandInk: '#fbf5e8', ring: '#a79f90',
  el: [['#2f7653', '#fff'], ['#c03d29', '#fff'], ['#e2a72e', '#24211d'], ['#b9bec5', '#24211d'], ['#264d80', '#fff']],
  title: 'Hahmlet, "Noto Serif KR", AppleMyungjo, Pretendard, -apple-system, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif',
  text: 'Pretendard, -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", sans-serif',
};
function splitLines(ctx, text, maxW) {
  const out = [];
  let line = '';
  for (const w of text.split(' ')) {
    const t = line ? line + ' ' + w : w;
    if (line && ctx.measureText(t).width > maxW) { out.push(line); line = w; }
    else line = t;
  }
  if (line) out.push(line);
  return out;
}
/* 줄 수는 그대로 두고 폭만 좁혀, 마지막 줄에 한 단어만 남지 않게 한다 */
function balanceLines(ctx, text, maxW) {
  let best = splitLines(ctx, text, maxW);
  const fits = ls => ls.every(l => ctx.measureText(l).width <= maxW);
  for (let w = maxW - 12; w > maxW * 0.5; w -= 12) {
    const ls = splitLines(ctx, text, w);
    if (ls.length !== best.length || !fits(ls)) break;
    best = ls;
  }
  return best;
}
/* 글꼴마다 폭이 달라, 칸을 넘치면 글자를 조금씩 줄인다 */
function fitFont(ctx, text, maxW, weight, size, family) {
  let s = size;
  do { ctx.font = `${weight} ${s}px ${family}`; s -= 1; } while (s > 18 && ctx.measureText(text).width > maxW);
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

function renderCard(data) {
  const { myStem, me, week, today, dayLabel = '오늘' } = data;
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
  const g = c.getContext('2d');
  const C = CARD, L = 60, W = 960, R = L + W; // 달력 종이의 왼쪽·폭·오른쪽
  const box = (x, y, w, h, fill) => { g.fillStyle = fill; g.fillRect(x, y, w, h); };
  const text = (t, x, y, fill, align = 'left') => { g.fillStyle = fill; g.textAlign = align; g.fillText(t, x, y); };
  const dot = (x, y, r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
  g.textBaseline = 'alphabetic';

  /* 바탕과 겹쳐 놓인 달력 종이 */
  box(0, 0, 1080, 1350, C.paper);
  g.strokeStyle = C.line; g.lineWidth = 2;
  [[16, 24], [8, 12], [0, 0]].forEach(([inset, down]) => {
    g.fillStyle = C.sheet; roundRect(g, L + inset, 66 + down, W - inset * 2, 1212, 14); g.fill(); g.stroke();
  });

  /* 머리띠와 스프링 일곱 쌍 */
  g.save(); roundRect(g, L, 66, W, 1212, 14); g.clip(); box(L, 66, W, 116, C.ink); g.restore();
  for (let i = 0; i < 7; i++) {
    const x = L + 20 + (i + 0.5) * ((W - 40) / 7);
    box(x - 10, 44, 6, 42, C.ring); box(x + 4, 44, 6, 42, C.ring);
  }
  g.font = `700 46px ${C.title}`; text('이번 주 오행 달력', L + 48, 145, C.bandInk);
  g.font = `600 32px ${C.text}`; text(`${fmtShort(week[0].date)} – ${fmtShort(week[6].date)}`, R - 48, 143, C.bandInk, 'right');

  /* 나 */
  const mine = `나는 ${EL_INFO[me].name}(${S.EL_H[me]}) 일간 · ${S.STEM[myStem]}`;
  dot(L + 66, 238, 18, C.el[me][0]);
  fitFont(g, mine, W - 150, 700, 44, C.text); text(mine, L + 100, 254, C.ink);

  /* 오늘: 그날 오행 색으로 옅게 물든 칸 */
  const [tc, tcInk] = C.el[today.el];
  const top = 294, H = 384;
  g.globalAlpha = 0.13; box(L + 1, top, W - 2, H, tc); g.globalAlpha = 1;
  box(L + 1, top, 28, H, tc);
  const tag = dayLabel === '오늘' ? '오늘' : '월요일 기준';
  g.font = `700 30px ${C.text}`;
  const tagW = g.measureText(tag).width + 36;
  g.fillStyle = C.ink; roundRect(g, L + 66, top + 48, tagW, 50, 8); g.fill();
  text(tag, L + 84, top + 84, C.bandInk);
  g.font = `700 148px ${C.title}`; text(String(today.date.getDate()), L + 60, top + 238, C.ink);
  g.font = `500 34px ${C.text}`; text(`${WD[today.date.getDay()]}요일`, L + 68, top + 298, C.ink);

  const bx = L + 300, bw = R - 48 - bx;
  dot(R - 84, top + 92, 42, tc);
  g.font = `700 40px ${C.text}`; text(EL_INFO[today.el].name, R - 84, top + 107, tcInk, 'center');
  g.font = `500 34px ${C.text}`; text(today.rel, bx, top + 84, C.ink);
  fitFont(g, today.kw, bw - 110, 700, 56, C.text); text(today.kw, bx, top + 150, C.ink);
  let size = 44, lines;
  do { g.font = `400 ${size}px ${C.text}`; lines = balanceLines(g, today.line, bw); size -= 2; } while (lines.length > 3 && size > 30);
  lines.forEach((t, i) => text(t, bx, top + 226 + i * 62, C.ink));

  /* 이번 주의 색동 */
  const wy = top + H, cw = W / 7;
  week.forEach((w, i) => {
    const x0 = Math.round(L + i * cw), x1 = Math.round(L + (i + 1) * cw), mid = (x0 + x1) / 2;
    const [bg, ink] = C.el[w.el];
    box(x0, wy, x1 - x0, 132, bg);
    g.font = `700 46px ${C.text}`; text(EL_INFO[w.el].name, mid, wy + 83, ink, 'center');
    if (w.isToday) { g.fillStyle = C.ink; roundRect(g, x0 + 12, wy + 148, x1 - x0 - 24, 104, 10); g.fill(); }
    g.font = `700 42px ${C.title}`; text(String(w.date.getDate()), mid, wy + 196, w.isToday ? C.bandInk : C.ink, 'center');
    g.font = `500 26px ${C.text}`; text(`${WD[w.date.getDay()]}요일`, mid, wy + 234, w.isToday ? C.bandInk : C.muted, 'center');
  });

  /* 산책 방향·시간 */
  const cy = wy + 268;
  box(L + 1, cy, W - 2, 132, C.wash); box(L + 1, cy, W - 2, 2, C.line); box(L + 1, cy + 130, W - 2, 2, C.line);
  box(L + W / 2 - 1, cy + 28, 2, 76, C.line);
  [[`${dayLabel} 산책 방향`, EL_INFO[today.dir].dir], ['어울리는 시간', EL_INFO[today.dir].hour]].forEach(([k, v], i) => {
    const x = L + 48 + i * (W / 2 - 4);
    g.font = `500 28px ${C.text}`; text(k, x, cy + 52, C.muted);
    fitFont(g, v, W / 2 - 84, 700, 40, C.text); text(v, x, cy + 102, C.ink);
  });

  /* 아래 */
  const invite = '너의 이번 주는? 생년월일만 넣으면 한 장.';
  fitFont(g, invite, W - 96, 700, 42, C.title); text(invite, L + 48, cy + 200, C.ink);
  [['재미로 보는 참고용 · 결과 보장 아님 · AI 도움으로 쓴 문장', 250], ['입력한 생년월일은 기기 안에서만 계산해요', 292]].forEach(([t, dy]) => {
    fitFont(g, t, W - 96, 400, 28, C.text); text(t, L + 48, cy + dy, C.muted);
  });

  const url = c.toDataURL('image/png');
  $('cardImg').src = url;
  $('saveCard').href = url;
  $('cardWrap').hidden = false;
}

/* ---------- 이벤트 ---------- */
async function copyShareLink() {
  if (!state) return;
  const url = buildShareUrl(startOfWeek(state.base));
  $('shareUrlInput').value = url;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    try {
      await navigator.clipboard.writeText(url);
      $('shareMsg').textContent = '공유 링크를 복사했어요. 생년월일과 시각은 담기지 않아요.';
      $('shareBox').hidden = true;
      return;
    } catch (_) {}
  }
  $('shareBox').hidden = false;
  const inp = $('shareUrlInput');
  inp.focus();
  inp.setSelectionRange(0, inp.value.length);
  let ok = false;
  try { ok = document.execCommand && document.execCommand('copy'); } catch (_) {}
  inp.setSelectionRange(0, 0);
  inp.scrollLeft = 0;
  $('shareMsg').textContent = ok
    ? '공유 링크를 복사했어요. 생년월일과 시각은 담기지 않아요.'
    : '아래 링크를 길게 눌러 복사해 주세요. 생년월일은 담기지 않아요.';
}

function init() {
  readShareParams();
  $('bt').innerHTML = SINJI.map((s, i) => `<option value="${i}">${s.name} · ${s.range}</option>`).join('');
  renderSample();
  $('goInput').onclick = () => { resetForm(); show('scr-input'); };
  $('backHome').onclick = () => show('scr-home');
  $('calSolar').onclick = () => setCal('solar');
  $('calLunar').onclick = () => setCal('lunar');
  $('bunknown').onchange = syncUnknown;
  $('birthForm').addEventListener('submit', submit);
  $('copyLink').onclick = copyShareLink;
  $('again').onclick = () => { resetForm(); show('scr-input'); };
  $('goPlus').onclick = () => show('scr-plus');
  $('plusBack').onclick = () => show('scr-result');
  $('wouldBuy').onclick = () => show('scr-thanks');
  $('tooPricey').onclick = () => show('scr-thanks');
  $('thanksBack').onclick = () => show('scr-result');
  $('minorBack').onclick = () => { resetForm(); show('scr-home'); };
  syncUnknown();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
