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
/* 큐레이션 정적 해설 사전 (AI 도움으로 작성한 현대적 생활 리듬·성향 관찰 문구, 점수·길흉·단정 없음) */
const COPY = {
  ilgan: {
    '갑': { symbol: '큰 나무 같은 결', summary: '방향을 정하면 곧게 밀고 나가는 편이에요.', strength: '새로운 일을 처음 시작하는 자리에서 힘이 나요.', pause: '내 방식만 맞다고 느껴지면 잠깐 멈춰 보세요.' },
    '을': { symbol: '덩굴과 풀꽃 같은 결', summary: '상황에 맞춰 부드럽게 길을 찾는 편이에요.', strength: '사람 사이를 잇고 조율하는 일에 잘 어울려요.', pause: '맞춰 주느라 내 뜻이 흐려지면 쉬어 가세요.' },
    '병': { symbol: '한낮의 햇빛 같은 결', summary: '마음이 겉으로 환하게 드러나는 편이에요.', strength: '분위기를 열고 사람을 모으는 자리와 잘 맞아요.', pause: '들뜬 마음에 말이 빨라지면 숨을 골라 보세요.' },
    '정': { symbol: '은은한 촛불 같은 결', summary: '가까운 것을 오래 세심하게 살피는 편이에요.', strength: '한 사람의 이야기를 깊이 듣는 자리와 어울려요.', pause: '작은 말이 자꾸 맴돌면 생각을 내려놓아 보세요.' },
    '무': { symbol: '넓은 산 같은 결', summary: '쉽게 흔들리지 않고 자리를 지키는 편이에요.', strength: '여러 사람의 중심을 잡아 주는 일에 어울려요.', pause: '바꾸기 싫은 마음이 커지면 한 걸음 물러나 보세요.' },
    '기': { symbol: '잘 고른 밭 같은 결', summary: '주변을 챙기며 차근차근 가꾸는 편이에요.', strength: '꾸준히 돌보고 정리하는 일을 편안하게 해내요.', pause: '남의 일까지 떠안고 있다면 몫을 나눠 보세요.' },
    '경': { symbol: '단단한 쇠 같은 결', summary: '맺고 끊는 기준이 또렷한 편이에요.', strength: '빠르게 정하고 마무리해야 할 때 돋보여요.', pause: '말끝이 딱딱해진다 싶으면 속도를 늦춰 보세요.' },
    '신': { symbol: '잘 다듬은 보석 같은 결', summary: '작은 차이를 알아보는 섬세한 편이에요.', strength: '고르고 다듬어 완성도를 높이는 일과 잘 맞아요.', pause: '사소한 흠만 눈에 들어오면 잠시 덮어 두세요.' },
    '임': { symbol: '큰 강물 같은 결', summary: '생각의 폭이 넓고 흐름을 잘 타는 편이에요.', strength: '낯선 정보와 사람을 두루 만날 때 생기가 돌아요.', pause: '벌여 둔 일이 많아지면 하나만 남겨 보세요.' },
    '계': { symbol: '촉촉한 이슬비 같은 결', summary: '조용히 살피며 속뜻을 헤아리는 편이에요.', strength: '자료를 모으고 차분히 생각하는 일과 어울려요.', pause: '남의 기분에 자꾸 물들면 혼자만의 시간을 가져요.' },
  },
  balance: {
    strong: { label: '채우는 결', desc: '스스로 채워 움직이는 리듬에 가까운 구성이에요.', tip: '이번 주에는 혼자 하던 일을 하나 나눠 보세요.' },
    soft: { label: '받아들이는 결', desc: '주변과 주고받으며 움직이는 리듬에 가까운 구성이에요.', tip: '이번 주에는 약속 사이에 쉬는 칸을 넣어 보세요.' },
    middle: { label: '고른 결', desc: '채우는 힘과 쓰는 힘이 비슷해 상황에 따라 리듬을 바꾸기 편한 쪽이에요.', tip: '이번 주에는 일한 시간과 쉰 시간을 견주어 보세요.' },
  },
  sinsal: {
    '천을귀인': { modern: '도움을 주고받는 인연', desc: '필요할 때 손 내미는 사람을 뜻하는 옛 이름이에요.', tip: '고마웠던 사람에게 짧은 안부를 먼저 보내 보세요.' },
    '역마': { modern: '이동과 변화의 리듬', desc: '자리를 옮기며 활기를 얻는 성향을 가리켜요.', tip: '한 정거장 먼저 내려 새로운 길로 걸어 보세요.' },
    '도화': { modern: '눈길을 끄는 표현력', desc: '사람들의 시선과 분위기를 잘 느끼는 감각이에요.', tip: '좋아하는 옷이나 사진으로 나를 표현해 보세요.' },
    '화개': { modern: '혼자 깊어지는 몰입', desc: '조용히 파고들며 생각을 쌓는 성향을 가리켜요.', tip: '알림을 끄고 좋아하는 일에 30분만 써 보세요.' },
    '공망': { modern: '비워 둔 여백', desc: '힘을 덜 주고 비워 두는 자리를 뜻하는 말이에요.', tip: '일정표에 아무것도 없는 칸을 하나 남겨 보세요.' },
  },
  tengodToday: {
    '비견': { do: '내 속도로 할 수 있는 일부터 시작해 보세요.', rest: '혼자 다 하려는 마음은 잠시 내려놓아요.', talk: '오래 알고 지낸 친구와 걷는 길이 어울려요.' },
    '겁재': { do: '함께하는 일의 순서와 몫을 먼저 정해 보세요.', rest: '남과 비교하는 일과 급한 결제는 잠깐 미뤄요.', talk: '여럿이 함께 몸을 움직이는 공간이 어울려요.' },
    '식신': { do: '떠오른 생각을 글이나 그림으로 남겨 보세요.', rest: '완벽하게 다듬으려는 마음은 조금 쉬게 해요.', talk: '맛있는 밥을 앞에 둔 가벼운 수다가 어울려요.' },
    '상관': { do: '익숙한 방식 하나를 작게 바꿔 보세요.', rest: '바로 받아치고 싶은 말은 한 번 더 읽어 봐요.', talk: '새 아이디어를 편히 꺼내는 자리가 어울려요.' },
    '편재': { do: '미뤄 둔 연락이나 바깥일을 하나 처리해 보세요.', rest: '계획에 없던 지출은 하루만 기다려 봐요.', talk: '사람이 오가는 카페나 시장 구경이 어울려요.' },
    '정재': { do: '가계부와 할 일 목록을 차례로 정리해 보세요.', rest: '작은 금액에 오래 마음 쓰는 일은 쉬어 가요.', talk: '조용한 책상에서 나누는 약속 이야기가 어울려요.' },
    '편관': { do: '가장 부담되는 일 하나만 골라 끝내 보세요.', rest: '새 부탁을 바로 떠맡는 일은 한 템포 늦춰요.', talk: '믿는 사람에게 부담을 털어놓는 대화가 어울려요.' },
    '정관': { do: '마감과 서류, 예약을 하나씩 확인해 보세요.', rest: '틀에 맞추느라 애쓰는 마음은 조금 풀어 줘요.', talk: '정돈된 공간에서 차분히 나누는 대화가 어울려요.' },
    '편인': { do: '궁금했던 주제를 혼자 깊이 찾아보세요.', rest: '꼬리를 무는 생각은 메모하고 잠시 덮어 둬요.', talk: '도서관이나 조용한 골목이 어울려요.' },
    '정인': { do: '배우고 싶던 것을 한 쪽만 읽어 보세요.', rest: '서둘러 결과를 내려는 마음은 쉬게 해 줘요.', talk: '조언을 구하고 고마움을 전하는 대화가 어울려요.' },
  },
  elNeed: {
    '목': { action: '창문을 열고 화분이나 가로수를 바라보세요.', colorHint: '초록 소품 하나와 나무가 많은 길이 어울려요.' },
    '화': { action: '볕이 드는 자리에서 따뜻한 차를 마셔 보세요.', colorHint: '따뜻한 주황빛 소품과 볕 좋은 한낮 산책이 어울려요.' },
    '토': { action: '발걸음을 느끼며 동네를 한 바퀴 걸어 보세요.', colorHint: '베이지·황토빛 소품과 익숙한 동네 길이 어울려요.' },
    '금': { action: '책상 위 물건을 세 개만 골라 정리해 보세요.', colorHint: '흰색이나 은색 소품과 탁 트인 길이 어울려요.' },
    '수': { action: '물 한 잔을 천천히 마시며 숨을 골라 보세요.', colorHint: '남색 소품과 물소리 들리는 저녁 길이 어울려요.' },
  },
  monthPreview: {
    '비견': '내 속도를 다시 맞추고 기준을 세워 보는 달이에요.',
    '겁재': '함께하는 사람과 몫과 순서를 맞춰 보는 달이에요.',
    '식신': '떠오른 생각을 편하게 꺼내 보는 달이에요.',
    '상관': '익숙한 방식을 조금씩 바꿔 보는 달이에요.',
    '편재': '바깥 활동과 만남을 넓혀 보는 달이에요.',
    '정재': '생활비와 할 일을 차곡차곡 정리하는 달이에요.',
    '편관': '할 일을 줄이고 하나에 집중해 보는 달이에요.',
    '정관': '약속과 규칙을 챙기며 일상을 다듬는 달이에요.',
    '편인': '혼자 생각하고 파고드는 시간을 늘려 보는 달이에요.',
    '정인': '배우고 쉬면서 천천히 채워 가는 달이에요.',
  },
};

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
  const stemName = S.STEM[myStem];
  const prof = COPY.ilgan[stemName];
  const nowDate = new Date();
  const nowCalc = S.calc({ y: nowDate.getFullYear(), m: nowDate.getMonth() + 1, d: nowDate.getDate(), hh: 12, mi: 0, unknown: true, lon: 127.5, solarTime: false, late: false });
  const daysToTerm = Math.max(0, Math.ceil((nowCalc.term.nextAt - nowDate.getTime()) / 86400000));
  const termChip = daysToTerm === 0 ? `오늘 절기 · ${nowCalc.term.next}` : `다음 절기 ${nowCalc.term.next} D-${daysToTerm}`;

  $('meRow').innerHTML = `<span class="el"><span style="background:${EL_INFO[me].color}"></span>${EL_INFO[me].name} 일간 · ${stemName}(${S.STEM_H[myStem]}) · ${r.animal}띠</span>` +
    `<span class="fine">${b.lunar ? `음력 ${b.m}.${b.d} → 양력 ${b.sy}.${pad2(b.sm)}.${pad2(b.sd)}` : `${b.sy}.${pad2(b.sm)}.${pad2(b.sd)}`}${b.unknown ? ' · 시각 모름' : ' · ' + b.sinjiName}</span>`;

  /* ① 정체성 요약 */
  $('meProfile').hidden = false;
  $('meProfile').innerHTML =
    `<div class="profile-sym">${prof.symbol}</div>` +
    `<p class="profile-sum">${prof.summary}</p>` +
    `<div class="profile-meta">` +
      `<span class="mini-chip">돕는 기운 <b>${EL_INFO[r.use].name}·${EL_INFO[r.sup].name}</b></span>` +
      `<span class="mini-chip">${termChip}</span>` +
    `</div>` +
    `<ul class="profile-notes">` +
      `<li><b>잘 살릴 때</b>${prof.strength}</li>` +
      `<li><b>쉬어 갈 때</b>${prof.pause}</li>` +
    `</ul>`;

  $('weekDays').innerHTML = week.map(w => `
    <li class="day${w.isToday ? ' today' : ''}">
      <div class="date"><b>${w.date.getDate()}</b>${WD[w.date.getDay()]}</div>
      <div class="body"><span class="rel"><strong>${w.rel}</strong> · ${w.kw}</span><div class="line">${w.line}</div></div>
      <span class="dot" style="background:${EL_INFO[w.el].color}">${EL_INFO[w.el].name}</span>
    </li>`).join('');

  const today = week.find(w => w.isToday) || week[0];
  const dayLabel = hasToday ? '오늘' : '월요일';
  const td = COPY.tengodToday[today.rel];
  $('todayDetail').hidden = false;
  $('todayDetail').innerHTML =
    `<div class="td-head"><b>${dayLabel}의 실천 3줄</b> · ${today.rel} <span style="white-space:nowrap">(${today.kw})</span></div>` +
    `<div class="td-grid">` +
      `<div class="td-row"><span class="td-lbl">잘 맞는 일</span><span class="td-txt">${td.do}</span></div>` +
      `<div class="td-row"><span class="td-lbl">쉴 일</span><span class="td-txt">${td.rest}</span></div>` +
      `<div class="td-row"><span class="td-lbl">공간·대화</span><span class="td-txt">${td.talk}</span></div>` +
    `</div>`;

  const dEl = today.dir;
  const needInfo = COPY.elNeed[EL_INFO[r.use].name];
  $('todayChips').innerHTML =
    `<span class="chip">${dayLabel} 산책 방향 · <b>${EL_INFO[dEl].dir}</b></span>` +
    `<span class="chip">어울리는 시간 · <b>${EL_INFO[dEl].hour}</b></span>`;
  $('elNeedLine').hidden = false;
  $('elNeedLine').innerHTML = `<b>${EL_INFO[r.use].name} 기운 채우기</b> · ${needInfo.action} ${needInfo.colorHint}`;

  /* ③ 오행 분포 5막대 (% 숫자는 점수로 보이지 않게 감추고 길이·말로만) */
  const maxPct = Math.max(...r.pct, 1);
  const balKey = (r.help >= 45 && r.help <= 55) ? 'middle' : (r.strong ? 'strong' : 'soft');
  const bal = COPY.balance[balKey];
  $('elCard').hidden = false;
  $('balanceBadge').textContent = bal.label;
  $('elBars').innerHTML = r.pct.map((v, i) => {
    const w = v <= 0.5 ? 0 : Math.max(4, Math.round((v / maxPct) * 100));
    const lv = v >= 28 ? '많음' : v >= 15 ? '보통' : v > 0.5 ? '적음' : '없음';
    return `<li class="el-bar-row"><span class="el-bar-name">${EL_INFO[i].name}</span><div class="el-track"><div class="el-fill e${i}" style="width:${w}%"></div></div><span class="el-bar-lv">${lv}</span></li>`;
  }).join('');
  $('balanceDesc').textContent = bal.desc;
  $('balanceTip').textContent = bal.tip;
  $('elHelpLine').innerHTML = `돕는 기운은 <b>${EL_INFO[r.use].name}(용신)</b>과 <b>${EL_INFO[r.sup].name}(희신)</b>으로 봤어요. 계절과 기운 구성에 따라 산책 방향·시간 제안의 근거가 돼요.`;

  /* ⑤ 접이식 원국 + 신살 순화 배지 최대 2개 */
  const pLabels = ['연주', '월주', '일주', '시주'];
  $('pillarsWrap').hidden = false;
  $('pillarsWrap').innerHTML =
    `<div class="fine">내 원국 (${r.pil.length}기둥)</div>` +
    `<div class="pillars-grid p${r.pil.length}">` +
    r.pil.map((q, i) => `<div class="pil-box"><div class="p-lbl">${pLabels[i]}</div><div class="p-han">${S.STEM_H[q.s]}${S.BR_H[q.b]}</div><div class="p-kor">${S.STEM[q.s]}${S.BR[q.b]}</div></div>`).join('') +
    `</div>`;

  const ss = S.sinsal(r).slice(0, 2);
  if (ss.length) {
    $('sinsalWrap').hidden = false;
    $('sinsalWrap').innerHTML =
      `<div class="fine">눈여겨볼 결 (맛보기 최대 2개)</div>` +
      ss.map(item => {
        const info = COPY.sinsal[item.name];
        return `<div class="sinsal-item"><span class="sinsal-badge">${info.modern}</span>${info.desc} ${info.tip}</div>`;
      }).join('') +
      `<div class="sinsal-note">옛 이름(${ss.map(x => x.name).join('·')})을 쉽게 풀어 쓴 참고용으로, 있고 없음이 좋고 나쁨은 아니에요.</div>`;
  } else {
    $('sinsalWrap').hidden = true;
  }

  /* ⑦ 2027년 1·2월 미리보기 + 3~12월 잠금 티저 */
  const teaserMonths = [1, 2].map(m => {
    const mc = S.calc({ y: 2027, m, d: 15, hh: 12, mi: 0, unknown: true, lon: 127.5, solarTime: false, late: false });
    const mp = mc.pil[1];
    const tg = S.tenGod(myStem, mp.s);
    return `<li class="teaser-item"><div class="teaser-top"><span class="teaser-mon">2027년 ${m}월 · ${S.STEM[mp.s]}${S.BR[mp.b]}월</span><span class="teaser-tg">${tg}</span></div><p class="teaser-line">${COPY.monthPreview[tg]}</p></li>`;
  }).join('');
  $('yearTeaser').hidden = false;
  $('teaserList').innerHTML = teaserMonths;

  $('rNote').textContent = b.unknown
    ? '시각을 넣지 않아 시주를 뺐어요. 방향과 시간은 참고로만 봐 주세요. 방향은 지금 있는 곳을 기준으로 한 산책 제안이에요.'
    : '방향과 시간은 지금 있는 곳을 기준으로 한 산책 제안이에요.';
  $('rBasis').textContent = '시각은 시진(2시간) 가운데 시각으로 계산했어요. 절기와 음력은 천문 계산으로, 일주는 자정에 바뀌는 기준(야자시)으로 계산해요. 주간 달력은 일간과 그날 천간의 관계만 본 가벼운 달력이에요.';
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
