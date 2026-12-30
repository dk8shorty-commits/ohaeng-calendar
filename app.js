/* 이번 주 오행 달력 — 사주 엔진(saju.js)을 기기 안에서만 돌린다. 생년월일은 어디로도 보내거나 저장하지 않는다. */
(function () {
'use strict';
const S = window.Saju;
const $ = id => document.getElementById(id);

/* ---------- GoatCounter 익명 전환 이벤트 ----------
   고정 문자열 키만 전송한다. 생년월일·시각·성별·일간·오행 같은 개인 입력값은 경로·제목·파라미터 어디에도 넣지 않는다.
   count.js가 없거나 차단된 환경(로컬·광고차단)에서는 조용히 넘어가 콘솔 에러를 만들지 않는다. */
const GC_HOST = 'dk8shorty-commits.github.io';
const GC_EVENT_KEYS = ['hero_cta', 'result_view', 'tab_2027', 'buy_click', 'scroll_50', 'scroll_90', 'sample_click', 'share_click'];
let gcLoading = false;
const gcEventQueue = [];
const scrollEventFired = { 50: false, 90: false };

function trackEvent(key) {
  if (GC_EVENT_KEYS.indexOf(key) === -1) return; // 화이트리스트의 고정 키만 전송
  try {
    if (window.goatcounter && typeof window.goatcounter.count === 'function') {
      window.goatcounter.count({ path: key, title: key, event: true });
      return;
    }
  } catch (_) {}
  if (gcLoading && window.location.hostname === GC_HOST) gcEventQueue.push(key);
}

/* 스크롤 깊이: 지금 화면의 스크롤 가능 구간(scrollHeight - viewport)을 기준으로 50%·90% 도달 시 세션당 1번 */
function trackScrollDepth() {
  try {
    const doc = document.documentElement;
    const scrollable = doc.scrollHeight - window.innerHeight;
    if (scrollable <= 0) return;
    const ratio = window.scrollY / scrollable;
    if (!scrollEventFired[50] && ratio >= 0.5) { scrollEventFired[50] = true; trackEvent('scroll_50'); }
    if (!scrollEventFired[90] && ratio >= 0.9) { scrollEventFired[90] = true; trackEvent('scroll_90'); }
  } catch (_) {}
}
function bindScrollTracking() {
  let ticking = false;
  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    const run = () => { ticking = false; trackScrollDepth(); };
    if (window.requestAnimationFrame) window.requestAnimationFrame(run);
    else setTimeout(run, 80);
  }, { passive: true });
}

/* 오행 다섯: 이름, 산책 방향, 생활 시간대, 색(기존 유지), 엠블럼 파일 */
const EL_INFO = [
  { name: '목', dir: '동쪽', hour: '오전 7~9시', color: '#2f7653', img: 'assets/el-wood.webp' },
  { name: '화', dir: '남쪽', hour: '오전 9시~오후 1시', color: '#c03d29', img: 'assets/el-fire.webp' },
  { name: '토', dir: '가까운 동네 한 바퀴', hour: '오후 1~3시', color: '#e2a72e', img: 'assets/el-earth.webp' },
  { name: '금', dir: '서쪽', hour: '오후 3~7시', color: '#b9bec5', img: 'assets/el-metal.webp' },
  { name: '수', dir: '북쪽', hour: '저녁 7~9시', color: '#264d80', img: 'assets/el-water.webp' },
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
    '나를 돕는 기운이 들어오는 날이에요. 배움과 조언이 잘 맞아요.',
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

/* 정적 해설 사전 (AI 도움으로 작성한 현대적 생활 리듬·성향 관찰 문구, 점수·길흉·단정 없음) */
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
  /* 2027 정미년(연간 정·丁)이 내 일간에 들어오는 십성 10종 — 한 줄 키워드와 한 줄 설명 */
  year2027Keyword: {
    '비견': { kw: '내 걸음을 맞추는 2027', line: '나와 닮은 기운이 두 번 서는 해예요. 내 기준으로 미뤄 둔 일 하나를 끝내 보세요.' },
    '겁재': { kw: '몫과 순서를 나누는 2027', line: '여럿의 속도가 한데 섞이는 해예요. 함께하는 일은 순서와 몫을 먼저 적어 두면 편해요.' },
    '식신': { kw: '편하게 꺼내 보는 2027', line: '떠오른 생각을 말과 손으로 꺼내기 편한 해예요. 잘하려는 마음보다 즐기는 마음을 앞에 둬요.' },
    '상관': { kw: '작게 바꿔 보는 2027', line: '익숙한 방식이 새롭게 보이는 해예요. 큰 변화보다 작은 실험이 잘 어울려요.' },
    '편재': { kw: '바깥으로 한 걸음, 2027', line: '만남과 움직임을 넓혀 보기 어울리는 해예요. 갈 곳과 쉴 날을 함께 정해 두면 든든해요.' },
    '정재': { kw: '차곡차곡 정리하는 2027', line: '작은 일을 꾸준히 쌓기 좋은 해예요. 고정비와 할 일을 한 장에 적어 보세요.' },
    '편관': { kw: '하나에 집중하는 2027', line: '해야 할 일이 또렷하게 다가오는 해예요. 가짓수를 줄이면 숨 돌릴 틈이 생겨요.' },
    '정관': { kw: '약속과 일상을 다듬는 2027', line: '정해진 틀 안에서 리듬을 찾기 편한 해예요. 작은 약속을 지키는 일이 하루를 받쳐 줘요.' },
    '편인': { kw: '조용히 파고드는 2027', line: '혼자 생각을 깊게 이어 가기 좋은 해예요. 궁금한 주제 하나면 충분해요.' },
    '정인': { kw: '천천히 채우는 2027', line: '배우고 쉬는 일이 나란히 어울리는 해예요. 나를 돌보는 시간을 일정에 먼저 넣어 봐요.' },
  },
  month_page: {
    '비견': { 'headline': '내 걸음 맞추기', 'overview': '나와 닮은 기운이 들어와 내 기준을 살피기 좋은 달이에요. 서두르기보다 내 걸음부터 맞춰 봐요.', 'focus': ['미뤄 둔 일 중 하나를 내 방식으로 끝내 보세요.', '매일 같은 시간에 10분씩 나를 위해 써 보세요.'], 'pause': '도움받을 일 하나는 곁의 사람에게 맡겨 봐요.', 'money_life': '나에게 쓰는 돈의 한도를 먼저 정해 두면 편해요.', 'question': '이번 달에 내 기준으로 고른 일은 무엇이었나요?' },
    '겁재': { 'headline': '몫과 순서 나누기', 'overview': '여럿의 속도가 한데 섞이는 달이에요. 함께 정한 순서가 있으면 마음이 한결 가벼워요.', 'focus': ['함께하는 일은 맡을 몫을 글로 적어 나눠 보세요.', '가족이나 동료의 일정을 먼저 한 번 물어보세요.'], 'pause': '남의 속도와 견주는 일은 잠깐 접어 두어요.', 'money_life': '나눠 낼 돈은 그날 바로 정리하면 개운해요.', 'question': '누구와 무엇을 나눴을 때 마음이 편했나요?' },
    '식신': { 'headline': '편하게 꺼내 보기', 'overview': '떠오른 생각을 말과 손으로 꺼내기 편한 달이에요. 잘하려는 마음보다 즐기는 마음을 앞에 둬요.', 'focus': ['하루 한 줄씩 떠오른 생각을 적어 보세요.', '좋아하는 음식을 직접 한 번 만들어 보세요.'], 'pause': '결과물을 자꾸 고치는 시간은 조금 줄여 봐요.', 'money_life': '외식과 간식에 쓸 금액을 주마다 나눠 두세요.', 'question': '가장 즐겁게 몰두한 순간은 언제였나요?' },
    '상관': { 'headline': '작게 바꿔 보기', 'overview': '익숙한 방식이 새롭게 보이는 달이에요. 큰 변화보다 작은 실험이 잘 어울려요.', 'focus': ['늘 하던 일의 순서를 하나만 바꿔 보세요.', '고치고 싶은 점을 세 줄로 정리해 보세요.'], 'pause': '답답해서 바로 보내려던 글은 하루 묵혀 봐요.', 'money_life': '쓰지 않는 정기 결제가 있는지 살펴보세요.', 'question': '바꿔 보니 의외로 편했던 것은 무엇인가요?' },
    '편재': { 'headline': '바깥으로 한 걸음', 'overview': '만남과 움직임을 넓혀 보기 어울리는 달이에요. 갈 곳과 쉴 날을 함께 정해 두면 든든해요.', 'focus': ['가 보고 싶던 동네 한 곳을 골라 걸어 보세요.', '오랜만인 사람에게 먼저 안부를 전해 보세요.'], 'pause': '빈 날마다 약속을 채우는 습관은 잠시 쉬어요.', 'money_life': '약속 전에 그날 쓸 금액을 미리 정해 보세요.', 'question': '새로 만난 사람이나 장소 중 무엇이 남았나요?' },
    '정재': { 'headline': '차곡차곡 정리하기', 'overview': '작은 일을 꾸준히 쌓기 좋은 달이에요. 눈에 보이게 정리하면 마음도 차분해져요.', 'focus': ['자주 쓰는 서랍 하나를 비우고 다시 채워 보세요.', '할 일은 하루 세 개까지만 적어 보세요.'], 'pause': '작은 오차까지 맞추려는 마음은 조금 풀어 줘요.', 'money_life': '고정비와 생활비를 나눠 한 장에 적어 보세요.', 'question': '꾸준히 해 보니 쌓인 것은 무엇이었나요?' },
    '편관': { 'headline': '하나에 집중하기', 'overview': '해야 할 일이 또렷하게 다가오는 달이에요. 가짓수를 줄이면 숨 돌릴 틈이 생겨요.', 'focus': ['이번 달에 끝낼 일을 하나만 적어 붙여 두세요.', '매주 하루 저녁은 일정 없이 비워 두세요.'], 'pause': '모든 부탁에 바로 답하는 습관은 잠시 늦춰요.', 'money_life': '마감이 있는 납부일부터 달력에 표시해 두세요.', 'question': '덜어 내고 나서 가벼워진 일은 무엇인가요?' },
    '정관': { 'headline': '약속과 일상 다듬기', 'overview': '정해진 틀 안에서 리듬을 찾기 편한 달이에요. 작은 약속을 지키는 일이 하루를 받쳐 줘요.', 'focus': ['일어나는 시간을 일주일만 똑같이 맞춰 보세요.', '미뤄 둔 서류나 예약을 하나 끝내 보세요.'], 'pause': '남의 기대에 맞추느라 애쓰는 시간은 줄여 봐요.', 'money_life': '납부일과 갱신일을 달력 한곳에 모아 보세요.', 'question': '나를 편하게 해 준 규칙은 무엇이었나요?' },
    '편인': { 'headline': '조용히 파고들기', 'overview': '혼자 생각을 깊게 이어 가기 좋은 달이에요. 궁금한 주제 하나면 충분해요.', 'focus': ['관심 있는 주제의 책을 한 권만 골라 보세요.', '자기 전 10분은 화면 대신 메모장을 펼쳐 보세요.'], 'pause': '답이 안 나는 고민은 적어 두고 산책을 나가요.', 'money_life': '강의나 책은 하나를 끝낸 뒤 다음을 골라요.', 'question': '새로 알게 된 내 모습은 무엇이었나요?' },
    '정인': { 'headline': '천천히 채우기', 'overview': '배우고 쉬는 일이 나란히 어울리는 달이에요. 나를 돌보는 시간을 일정에 먼저 넣어 봐요.', 'focus': ['조언을 듣고 싶은 사람에게 질문을 하나 보내요.', '주말 반나절은 쉬는 시간으로 먼저 표시해요.'], 'pause': '빨리 보여 주고 싶은 마음은 조금 기다려 줘요.', 'money_life': '배움에 쓸 금액을 따로 떼어 이름을 붙여 보세요.', 'question': '이번 달에 나를 채워 준 말은 무엇이었나요?' },
  },
  solar_term_dec: {
    '대설': { 'meaning': '눈이 많이 내린다는 뜻으로, 안으로 모으는 때예요.', 'ritual': '따뜻한 음료를 마시며 남은 일을 세 줄로 적어요.' },
    '동지': { 'meaning': '밤이 가장 길고, 이날부터 낮이 조금씩 길어져요.', 'ritual': '팥죽이나 따뜻한 한 끼를 먹고 일찍 불을 꺼요.' },
  },
  solar_term_jan: {
    '소한': { 'meaning': '작은 추위라는 뜻이지만, 몹시 춥게 느껴지는 때예요.', 'ritual': '따뜻한 옷을 꺼내 두고 이번 주 일정을 가볍게 봐요.' },
    '대한': { 'meaning': '스물네 절기의 마지막으로, 겨울을 배웅하는 때예요.', 'ritual': '묵은 물건 하나를 정리하고 창문을 잠깐 열어 봐요.' },
  },
  solar_term_feb: {
    '입춘': { 'meaning': '봄이 들어선다는 뜻으로, 새 계절을 여는 때예요.', 'ritual': '창문을 열고 올봄에 해 보고 싶은 일을 하나 적어요.' },
    '우수': { 'meaning': '눈이 녹아 비가 된다는 뜻으로, 언 것이 풀리는 때예요.', 'ritual': '두꺼운 옷 하나를 정리하고 가볍게 동네를 걸어요.' },
  },
  product_pitch: {
    'title': '나의 2027 열두 달 달력',
    'subtitle': '사주 대운과 베딕 대운을 나란히 놓고, 2027년 열두 달을 내 속도에 맞게 쓰는 달력이에요.',
    'price_label': '5,900원',
    'volume_label': '총 36쪽 · 4쪽 샘플 공개',
    'toc': [
      '표지 · 사용법 · 내 사주 요약 (3쪽)',
      '2027년 두 글자 흐름 · 쪽별 목차 (2쪽)',
      '달마다 달력과 생활 해설 (24쪽)',
      '스물네 절기 이야기와 작은 루틴 (1쪽)',
      '오행별 동네 산책 · 한 해 돌아보기 (2쪽)',
      '사주·베딕 대운 교차 비교와 아홉 구간 (2쪽)',
      '열두 달 작은 실천표 · 용어·출처·고지 (2쪽)',
    ],
    'reasons': [
      '두 전통(사주·베딕)이 같은 시기를 어떻게 다르게 부르는지 나란히 살펴볼 수 있어요.',
      '한 달에 두 쪽씩 달력과 해설을 둬서, 매달 찾아보지 않고 바로 넘겨 볼 수 있어요.',
    ],
  },
};

const NOTICE = '이 기기에서 계산했고, 설명 문장은 AI의 도움을 받아 미리 썼어요. 그림도 AI 도구로 만들었어요. 재미로 보는 참고용이며 결과를 보장하지 않아요. 건강·법률·투자처럼 중요한 결정의 근거로 쓰지 마세요. 방문 수는 쿠키 없이 익명으로만 셉니다.';
const PUBLIC_BASE_URL = 'https://dk8shorty-commits.github.io/ohaeng-calendar/';

let cal = 'solar';
let state = null; // 마지막 계산 결과(메모리에만)
let currentTab = 'month'; // today | week | month | year
let pendingTab = null; // 입력 전 누른 하단 탭 기억
let targetWeekMon = null;
let incomingSrc = '';
let inHistoryPop = false;
let lastNavKey = '';
let janExpanded = false;
let daeunSex = null; // 메모리 전용 ('male' | 'female' | null) — 저장·전송 없음
let helpUid = 0; // 월간 달력의 ? 도움말 상자 id 충돌 방지

function isSandboxedNullOrigin() {
  try { return window.origin === 'null' || window.location.origin === 'null'; }
  catch (_) { return false; }
}

function pushNav(navKey) {
  if (inHistoryPop || navKey === lastNavKey) return;
  lastNavKey = navKey;
  try {
    if (window.history && window.history.pushState) {
      window.history.pushState({ view: navKey }, '');
    }
  } catch (_) {}
}

function replaceNav(navKey) {
  lastNavKey = navKey;
  try {
    if (window.history && window.history.replaceState) {
      window.history.replaceState({ view: navKey }, '');
    }
  } catch (_) {}
}

function setTabUi(tab) {
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.setAttribute('aria-pressed', String(btn.dataset.tab === tab));
  });
}

function setYearSticky(on) {
  const el = $('yearStickyCta');
  if (el) el.hidden = !on;
  const r = $('scr-result');
  if (r) r.classList.toggle('year-active', !!on);
}

/* 해설·도움말 상자가 하단 고정 탭바·고정 CTA에 가리지 않으면 필요할 때만 부드럽게 스크롤한다.
   이미 완전히 보이면 움직이지 않는다. */
function revealAboveFixedBar(el) {
  if (!el) return;
  try {
    const r = el.getBoundingClientRect();
    if (!r.height) return;
    const tab = $('tabBar');
    let limit = tab ? tab.getBoundingClientRect().top : window.innerHeight;
    const sticky = $('yearStickyCta');
    if (sticky && !sticky.hidden) {
      const sr = sticky.getBoundingClientRect();
      if (sr.height > 0) limit = Math.min(limit, sr.top);
    }
    const GAP = 20, TOP_GAP = 12;
    const maxBottom = limit - GAP;
    let delta = 0;
    if (r.bottom > maxBottom) delta = r.bottom - maxBottom;
    if (r.top - delta < TOP_GAP) delta = r.top - TOP_GAP;
    if (Math.abs(delta) < 1) return;
    const reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const target = Math.max(0, window.scrollY + delta);
    try {
      window.scrollTo({ top: target, behavior: reduce ? 'auto' : 'smooth' });
    } catch (_) {
      window.scrollBy(0, delta);
    }
  } catch (_) {}
}

/* 작은 '?' 도움말 토글: aria-controls가 가리키는 상자를 열고 닫는다 (터치 환경용) */
function bindTermHelp() {
  document.addEventListener('click', e => {
    const btn = e.target && e.target.closest ? e.target.closest('button.term-q') : null;
    if (!btn) return;
    const box = document.getElementById(btn.getAttribute('aria-controls') || '');
    if (!box) return;
    const willOpen = btn.getAttribute('aria-expanded') !== 'true';
    btn.setAttribute('aria-expanded', String(willOpen));
    box.hidden = !willOpen;
    if (willOpen) revealAboveFixedBar(box);
  });
}

function show(id, opts) {
  const skipPush = opts && opts.skipPush;
  ['scr-home', 'scr-input', 'scr-result', 'scr-plus', 'scr-thanks', 'scr-minor'].forEach(s => { $(s).hidden = (s !== id); });
  if (id !== 'scr-result') { setTabUi(''); setYearSticky(false); }
  if (!skipPush) pushNav(id);
  window.scrollTo(0, 0);
}

/* plusContent를 2027 탭 슬롯과 단독 scr-plus 사이에서 이동시켜 ID 중복 없이 재사용 */
function mountPlusInto(target) {
  const el = $('plusContent');
  if (el && target && el.parentElement !== target) target.appendChild(el);
}

function switchTab(tab, opts) {
  const skipPush = opts && opts.skipPush;
  if (!state) {
    pendingTab = tab;
    show('scr-input');
    return;
  }
  currentTab = tab;
  if (tab === 'year') {
    mountPlusInto($('yearPlusSlot'));
  }
  show('scr-result', { skipPush: true });
  ['today', 'week', 'month', 'year'].forEach(t => {
    $('panel-' + t).hidden = (t !== tab);
  });
  const titles = { today: '오늘의 기운', week: '이번 주 흐름', month: '이번 달 한 장', year: '2027 열두 달' };
  $('rTitle').textContent = titles[tab] || '오늘의 기운';
  setTabUi(tab);
  setYearSticky(tab === 'year');
  if ($('nyTeaser')) $('nyTeaser').hidden = (tab === 'year') || !state;
  if (!skipPush) pushNav('tab:' + tab);
  window.scrollTo(0, 0);
}

function applyNavKey(navKey) {
  if (!navKey || navKey === 'scr-home') {
    show('scr-home', { skipPush: true });
    return;
  }
  if (navKey.startsWith('tab:')) {
    const t = navKey.slice(4);
    if (state && ['today', 'week', 'month', 'year'].includes(t)) {
      switchTab(t, { skipPush: true });
    } else {
      show('scr-home', { skipPush: true });
    }
    return;
  }
  if (navKey === 'scr-result') {
    if (state) switchTab(currentTab, { skipPush: true });
    else show('scr-home', { skipPush: true });
    return;
  }
  if (navKey === 'scr-plus') {
    if (state) switchTab('year', { skipPush: true });
    else show('scr-home', { skipPush: true });
    return;
  }
  if (navKey === 'scr-thanks') {
    show('scr-thanks', { skipPush: true });
    return;
  }
  if (navKey === 'scr-input' || navKey === 'scr-minor') {
    show(navKey, { skipPush: true });
    return;
  }
  show('scr-home', { skipPush: true });
}

/* ---------- 주간 달력 & 개인정보 없는 공유 URL (?w, ?src) ---------- */
function startOfWeek(base) {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  const back = (d.getDay() + 6) % 7;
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
    return { date: d, rel, el, kw: REL[rel].kw, line: REL[rel].lines[v], isToday, dir: dirIndex(r, el).dirEl };
  });
}

/* ---------- 절기 계산 (한국 시간 KST = UTC+9) ---------- */
function termsInMonthKst(year, month) {
  const out = [];
  for (let i = 0; i < 24; i++) {
    const ms = S.termMs(year, i);
    const kst = new Date(ms + 9 * 3600000);
    if (kst.getUTCFullYear() === year && (kst.getUTCMonth() + 1) === month) {
      out.push({
        name: S.TERMS[i],
        y: kst.getUTCFullYear(),
        m: kst.getUTCMonth() + 1,
        d: kst.getUTCDate(),
        hh: kst.getUTCHours(),
        mi: kst.getUTCMinutes(),
      });
    }
  }
  out.sort((a, b) => a.d - b.d);
  return out;
}

/* 전체 24절기 기준 다음 절기(한국 시간 날짜 차이) */
function nextSolarTermKst(nowDate) {
  const kstNow = new Date(nowDate.getTime() + 9 * 3600000);
  const todayUtc = Date.UTC(kstNow.getUTCFullYear(), kstNow.getUTCMonth(), kstNow.getUTCDate());
  const y0 = kstNow.getUTCFullYear();
  let best = null;
  for (let y = y0; y <= y0 + 1; y++) {
    for (let i = 0; i < 24; i++) {
      const ms = S.termMs(y, i);
      const kt = new Date(ms + 9 * 3600000);
      const tUtc = Date.UTC(kt.getUTCFullYear(), kt.getUTCMonth(), kt.getUTCDate());
      const diff = Math.round((tUtc - todayUtc) / 86400000);
      if (diff >= 0 && (!best || diff < best.diff || (diff === best.diff && ms < best.ms))) {
        best = { name: S.TERMS[i], diff, ms, m: kt.getUTCMonth() + 1, d: kt.getUTCDate() };
      }
    }
  }
  return best;
}

/* ---------- 첫 화면 예시 (실제 천문 일진 + 기토 일간 기준으로 정확히 계산) ---------- */
function renderSample() {
  const sampleBase = activeBaseDate();
  const sampleDays = weekDays(sampleBase);
  const sampleMyStem = 5; // 기(己) 토 일간 예시
  const v = weekVariant(startOfWeek(sampleBase));
  $('sampleDays').innerHTML = sampleDays.map(d => {
    const dp = S.dayPillar(d.getFullYear(), d.getMonth() + 1, d.getDate());
    const rel = S.tenGod(sampleMyStem, dp.s);
    const el = S.STEM_E[dp.s];
    return `
    <li class="day">
      <div class="date"><b>${WD[d.getDay()]}</b></div>
      <div class="body"><span class="rel"><strong>${rel}</strong> · ${REL[rel].kw}</span><div class="line">${REL[rel].lines[v]}</div></div>
      <span class="dot e${el}" style="background:${EL_INFO[el].color}" role="img" aria-label="오행 ${EL_INFO[el].name}">${S.EL_H[el]}</span>
    </li>`;
  }).join('');
  const mon = sampleDays[0], sun = sampleDays[6];
  if (targetWeekMon) {
    const wk = isoWeekKey(targetWeekMon);
    $('sampleRange').textContent = `예시 · ${wk} (${fmtShort(mon)} – ${fmtShort(sun)})`;
  } else {
    $('sampleRange').textContent = `예시 (기 일간) · ${fmtShort(mon)} – ${fmtShort(sun)}`;
  }
  $('homeNotice').textContent = NOTICE;
}

/* ---------- 2027 상품 안내 채우기 ---------- */
function renderProductPitch() {
  const pp = COPY.product_pitch;
  $('pTitle').textContent = pp.title;
  $('pSubtitle').textContent = pp.subtitle;
  $('pPrice').textContent = pp.price_label;
  $('pVolume').textContent = pp.volume_label;
  $('pToc').innerHTML = pp.toc.map(t => `<li>${t}</li>`).join('');
  $('pReasons').innerHTML = pp.reasons.map(t => `<li>${t}</li>`).join('');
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
function clearState() {
  state = null;
  janExpanded = false;
  daeunSex = null;
  clearDaeunUI();
  $('cardImg').removeAttribute('src');
  $('saveCard').setAttribute('href', '#');
  $('cardWrap').hidden = true;
  $('shareMsg').textContent = '';
  $('shareBox').hidden = true;
  $('shareUrlInput').value = '';
  ['ilganHelpBox', 'tengodHelpBox', 'sampleIlganHelp'].forEach(id => { const el = $(id); if (el) el.hidden = true; });
  document.querySelectorAll('button.term-q[aria-expanded="true"]').forEach(b => b.setAttribute('aria-expanded', 'false'));
  $('monthMount').innerHTML = '';
  $('janFullWrap').innerHTML = '';
  $('janFullWrap').hidden = true;
  if ($('nyTeaser')) $('nyTeaser').hidden = true;
  if ($('nyCardImg')) $('nyCardImg').removeAttribute('src');
  if ($('nyCardSave')) $('nyCardSave').setAttribute('href', '#');
  if ($('nyCardWrap')) $('nyCardWrap').hidden = true;
  if ($('nyShareMsg')) $('nyShareMsg').textContent = '';
  setYearSticky(false);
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
  janExpanded = false;
  state = { b, r, myStem: r.pil[2].s, me: S.STEM_E[r.pil[2].s], base: activeBaseDate() };
  renderResult();
  const dest = pendingTab || (targetWeekMon ? 'week' : 'month');
  pendingTab = null;
  switchTab(dest);
  trackEvent('result_view');
}

/* ---------- 절기 해설 찾기 (12월·1월·2월) ---------- */
function findTermDesc(name) {
  return (COPY.solar_term_dec && COPY.solar_term_dec[name])
    || (COPY.solar_term_jan && COPY.solar_term_jan[name])
    || (COPY.solar_term_feb && COPY.solar_term_feb[name])
    || null;
}

/* ---------- 이번 달 한 장 렌더 (연·월 재사용, ID 중복 없음) ---------- */
function renderMonthPageInto(container, y, m, myStem, opts) {
  const uid = 'mp' + (++helpUid);
  const showCta = !opts || opts.showCta !== false;
  const now = new Date();
  const isCurrentMonth = (now.getFullYear() === y && (now.getMonth() + 1) === m);
  const todayD = isCurrentMonth ? now.getDate() : -1;
  const defaultSel = isCurrentMonth ? todayD : 1;

  /* 십성은 그달 15일의 월주로 계산 (2026-12 -> 경자월, 2027-01 -> 신축월) */
  const mc = S.calc({ y, m, d: 15, hh: 12, mi: 0, unknown: true, lon: 127.5, solarTime: false, late: false });
  const mp = mc.pil[1];
  const mpLabel = `${S.STEM[mp.s]}${S.BR[mp.b]}월`;
  const tg = S.tenGod(myStem, mp.s);
  const info = COPY.month_page[tg];

  /* 배너 이미지: 12·1·2월 전용 그림, 그 외 달은 hero-night 상단(달과 가지) */
  let bannerSrc = 'assets/hero-night.webp';
  let bannerCls = 'month-banner';
  let imgCls = 'crop-top';
  if (m === 12) { bannerSrc = 'assets/month-12.webp'; bannerCls += ' align-right'; imgCls = ''; }
  else if (m === 1) { bannerSrc = 'assets/month-01.webp'; imgCls = ''; }
  else if (m === 2) { bannerSrc = 'assets/month-02.webp'; imgCls = ''; }

  const terms = termsInMonthKst(y, m);
  const termByDay = {};
  terms.forEach(t => { termByDay[t.d] = t.name; });

  const firstDow = (new Date(y, m - 1, 1).getDay() + 6) % 7;
  const lastDay = new Date(y, m, 0).getDate();
  const cells = [];
  for (let i = 0; i < firstDow; i++) cells.push('<div class="c-cell empty" aria-hidden="true"></div>');
  for (let d = 1; d <= lastDay; d++) {
    const dp = S.dayPillar(y, m, d);
    const el = S.STEM_E[dp.s];
    const isToday = (d === todayD);
    const isSel = (d === defaultSel);
    const termName = termByDay[d] || '';
    cells.push(
      `<button type="button" class="c-cell${isToday ? ' is-today' : ''}${isSel ? ' is-selected' : ''}" data-day="${d}" aria-pressed="${isSel}" aria-label="${m}월 ${d}일, 오행 ${EL_INFO[el].name}${termName ? ', 절기 ' + termName : ''}${isToday ? ', 오늘' : ''}">` +
        `<span class="c-num">${d}</span>` +
        `<span class="c-el e${el}" aria-hidden="true">${S.EL_H[el]}</span>` +
        (termName ? `<span class="c-term">${termName}</span>` : '') +
      `</button>`
    );
  }

  const termListHtml = terms.map(t => {
    const descObj = findTermDesc(t.name);
    return `<li class="term-item">` +
      `<div class="term-top"><span class="term-name">${t.name}</span><span class="term-date">${t.m}월 ${t.d}일</span></div>` +
      (descObj ? `<p class="term-desc">${descObj.meaning}</p><p class="term-ritual">${descObj.ritual}</p>` : '') +
    `</li>`;
  }).join('');

  const ctaHtml = showCta ? `
    <div class="month-cta-band">
      <p class="month-bridge">2027년 열두 달도 이렇게 펼쳐져요.<br>달마다 달력과 해설을 두 쪽씩 묶어 준비하고 있어요.</p>
      <button type="button" class="gold-btn go-plus-btn">2027 열두 달 안내 보기</button>
    </div>` : '';

  container.innerHTML = `
    <div class="sheet month-sheet">
      <div class="${bannerCls}">
        <img class="${imgCls}" src="${bannerSrc}" width="1200" height="600" alt="" loading="lazy">
        <div class="month-banner-scrim" aria-hidden="true"></div>
        <div class="month-banner-copy">
          <p class="month-pillar">${mpLabel} (15일 기준) · ${tg}<button type="button" class="term-q term-q-sm term-q-onimg" aria-controls="${uid}-pillar-help" aria-expanded="false" aria-label="십성 용어 뜻 보기">?</button></p>
          <h3 class="month-title">${y}년 ${m}월</h3>
        </div>
      </div>
      <div class="month-intro">
        <p class="term-help-box month-pillar-help" id="${uid}-pillar-help" hidden>${tg} 같은 이름은 '나(일간)'와 이 달 월주 천간의 관계를 이르는 십성 용어예요.</p>
        <p class="month-headline">${info.headline}</p>
        <p class="month-overview">${info.overview}</p>
        <p class="month-basis-note">월주는 그달 15일 기준이라 절기 전후에는 실제 절기 월주와 다를 수 있어요.</p>
      </div>

      <div class="cal-wrap">
        <div class="cal-wd" aria-hidden="true">
          <span>월</span><span>화</span><span>수</span><span>목</span><span>금</span><span>토</span><span>일</span>
        </div>
        <div class="cal-grid" role="group" aria-label="${y}년 ${m}월 달력">${cells.join('')}</div>
        <div class="cal-day-detail" aria-live="polite"></div>
        <p class="cal-legend"><strong>木 나무 · 火 불 · 土 흙 · 金 쇠 · 水 물</strong><br>동그라미는 그날 천간의 오행이에요. ${isCurrentMonth ? '테두리가 있는 날이 오늘이에요.' : '날짜를 누르면 그날의 한 줄을 보여드려요.'}</p>
      </div>

      <div class="month-block">
        <h4 class="m-sub">이달의 절기</h4>
        <ul class="term-list">${termListHtml}</ul>
      </div>
      <div class="month-block">
        <h4 class="m-sub">이번 달 챙겨 볼 일</h4>
        <ul class="m-focus">${info.focus.map(line => `<li>${line}</li>`).join('')}</ul>
      </div>
      <div class="month-block">
        <h4 class="m-sub">한 템포 쉬어 갈 일</h4>
        <p class="m-text">${info.pause}</p>
      </div>
      <div class="month-block">
        <h4 class="m-sub">생활과 돈 리듬</h4>
        <p class="m-text">${info.money_life}</p>
      </div>
      <div class="month-q-box">
        <span class="m-q-lbl">이달의 질문</span>
        <p class="m-q-txt">${info.question}</p>
      </div>
      ${ctaHtml}
    </div>`;

  const detailBox = container.querySelector('.cal-day-detail');
  const cddHelpId = `${uid}-day-help`;
  function showDayLine(dayNum) {
    const dt = new Date(y, m - 1, dayNum);
    const dp = S.dayPillar(y, m, dayNum);
    const rel = S.tenGod(myStem, dp.s);
    const v = weekVariant(startOfWeek(dt));
    detailBox.innerHTML =
      `<div class="cdd-head">${m}월 ${dayNum}일 · <span>${rel}</span><button type="button" class="term-q term-q-sm" aria-controls="${cddHelpId}" aria-expanded="false" aria-label="십성 용어 뜻 보기">?</button> · ${REL[rel].kw}</div>` +
      `<p class="cdd-line">${REL[rel].lines[v]}</p>` +
      `<p class="term-help-box" id="${cddHelpId}" hidden>비견·식신 같은 이름은 '나(일간)'와 그날 천간의 관계를 이르는 십성 용어예요.</p>`;
    container.querySelectorAll('button.c-cell').forEach(btn => {
      const sel = (+btn.dataset.day === dayNum);
      btn.classList.toggle('is-selected', sel);
      btn.setAttribute('aria-pressed', String(sel));
    });
  }
  showDayLine(defaultSel);
  container.querySelectorAll('button.c-cell').forEach(btn => {
    btn.addEventListener('click', () => {
      showDayLine(+btn.dataset.day);
      revealAboveFixedBar(detailBox);
    });
  });
  const ctaBtn = container.querySelector('.go-plus-btn');
  if (ctaBtn) ctaBtn.addEventListener('click', () => switchTab('year'));
}

/* ---------- 경계 출생 참고 안내 (절기·시진 경계 근처일 때만) ---------- */
/* saju.js: term.risky = 절기 경계 30분 이내(시각 모름이면 24시간 이내), hourEdgeMin = 시진 경계까지 남은 분(0~60) */
const HOUR_EDGE_MIN = 15;
function buildEdgeNote(r) {
  const termNear = !!(r.term && r.term.risky);
  const hourNear = r.hourEdgeMin != null && r.hourEdgeMin <= HOUR_EDGE_MIN;
  if (!termNear && !hourNear) return '';
  const unknown = !!(state && state.b && state.b.unknown);
  if (termNear && hourNear) return '절기와 시진 경계에 가까운 시각이에요. 실제 출생 시각이 몇 분 다르면 월주·시주가 달라질 수 있어 참고용으로 봐 주세요.';
  if (termNear) return unknown
    ? '절기 경계에 가까운 날이에요. 실제 출생 시각이 몇 시간 다르면 월주가 달라질 수 있어 참고용으로 봐 주세요.'
    : '절기 경계에 가까운 시각이에요. 실제 출생 시각이 몇 분 다르면 월주가 달라질 수 있어 참고용으로 봐 주세요.';
  return '시진 경계에 가까운 시각이에요. 실제 출생 시각이 몇 분 다르면 시주가 달라질 수 있어 참고용으로 봐 주세요.';
}

/* ---------- 결과 전체 렌더 ---------- */
function renderResult() {
  const { b, r, myStem, me, base } = state;
  const week = buildWeek(myStem, r, base);
  const mon = week[0].date, sun = week[6].date;
  const wkKey = isoWeekKey(mon);
  const hasToday = week.some(w => w.isToday);

  $('rRange').textContent = `${fmtShort(mon)} – ${fmtShort(sun)} · ${wkKey}`;
  $('rWeekBadge').textContent = hasToday ? '이번 주' : (incomingSrc ? '공유 주간' : wkKey);
  $('rTodayBadge').textContent = hasToday ? '오늘' : '월요일 기준';
  $('todaySheetTitle').textContent = hasToday ? '오늘의 하루' : '월요일 기준 하루';

  $('shareMsg').textContent = '';
  $('shareBox').hidden = true;
  $('shareUrlInput').value = buildShareUrl(mon);

  const stemName = S.STEM[myStem];
  const prof = COPY.ilgan[stemName];
  const nowDate = new Date();
  const nextTerm = nextSolarTermKst(nowDate);
  const termChip = nextTerm.diff === 0 ? `오늘 절기 · ${nextTerm.name}` : `다음 절기 ${nextTerm.name} D-${nextTerm.diff}`;

  if ($('ilganHelpBox')) $('ilganHelpBox').hidden = true;
  if ($('ilganHelpBtn')) $('ilganHelpBtn').setAttribute('aria-expanded', 'false');
  $('meRow').innerHTML = `<span class="el"><span style="background:${EL_INFO[me].color}"></span>${EL_INFO[me].name} 일간<button type="button" class="term-q term-q-sm" id="ilganHelpBtn" aria-controls="ilganHelpBox" aria-expanded="false" aria-label="일간 뜻 보기">?</button> · ${stemName}(${S.STEM_H[myStem]}) · ${r.animal}띠</span>` +
    `<span class="fine">${b.lunar ? `음력 ${b.m}.${b.d} → 양력 ${b.sy}.${pad2(b.sm)}.${pad2(b.sd)}` : `${b.sy}.${pad2(b.sm)}.${pad2(b.sd)}`}${b.unknown ? ' · 시각 모름' : ' · ' + b.sinjiName}</span>`;

  /* 오행 5엠블럼 + 정체성 요약 */
  const embHtml = EL_INFO.map((el, i) => {
    const cls = i === me ? 'emb me-el' : (i === r.use || i === r.sup ? 'emb help-el' : 'emb');
    return `<div class="${cls}"><img src="${el.img}" width="640" height="640" alt="${el.name}"><span>${el.name}${i === me ? ' · 나' : ''}</span></div>`;
  }).join('');
  $('meProfile').hidden = false;
  $('meProfile').innerHTML =
    `<div class="emblem-strip">${embHtml}</div>` +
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

  /* 경계 출생 참고 안내: 오늘(원국) 탭과 대운 탭에 같은 문구를 넣고, 경계가 아니면 숨긴다 */
  const edgeMsg = buildEdgeNote(r);
  ['edgeNoteToday', 'edgeNoteDaeun'].forEach(id => {
    const el = $(id);
    el.textContent = edgeMsg;
    el.hidden = !edgeMsg;
  });

  /* 이번 주 목록 — 목록 안에서 해·달이 바뀌는 첫 날짜에 작은 라벨('N월' / '연도 · N월') */
  if ($('tengodHelpBox')) $('tengodHelpBox').hidden = true;
  if ($('tengodHelpBtn')) $('tengodHelpBtn').setAttribute('aria-expanded', 'false');
  $('weekDays').innerHTML = week.map((w, i) => {
    const prevD = i === 0
      ? new Date(w.date.getFullYear(), w.date.getMonth(), w.date.getDate() - 1)
      : week[i - 1].date;
    const yearChanged = w.date.getFullYear() !== prevD.getFullYear();
    const monthChanged = w.date.getMonth() !== prevD.getMonth();
    const chgHtml = yearChanged
      ? `<span class="date-change"><b class="dc-year">${w.date.getFullYear()}</b> · ${w.date.getMonth() + 1}월</span>`
      : monthChanged
        ? `<span class="date-change">${w.date.getMonth() + 1}월</span>`
        : '';
    return `
    <li class="day${w.isToday ? ' today' : ''}${chgHtml ? ' month-start' : ''}">
      <div class="date"><b>${w.date.getDate()}</b>${WD[w.date.getDay()]}</div>
      <div class="body">${chgHtml}<span class="rel"><strong>${w.rel}</strong> · ${w.kw}</span><div class="line">${w.line}</div></div>
      <span class="dot e${w.el}" style="background:${EL_INFO[w.el].color}" role="img" aria-label="오행 ${EL_INFO[w.el].name}">${S.EL_H[w.el]}</span>
    </li>`;
  }).join('');

  /* 오늘 실천 3줄 */
  const today = week.find(w => w.isToday) || week[0];
  const dayLabel = hasToday ? '오늘' : '월요일';
  const td = COPY.tengodToday[today.rel];
  $('todayDetail').hidden = false;
  $('todayDetail').innerHTML =
    `<div class="td-head"><b>${dayLabel}의 실천 3줄</b> · ${today.rel}<button type="button" class="term-q term-q-sm" aria-controls="todayTengodHelp" aria-expanded="false" aria-label="십성 용어 뜻 보기">?</button> <span style="white-space:nowrap">(${today.kw})</span></div>` +
    `<p class="term-help-box" id="todayTengodHelp" hidden>비견·식신 같은 이름은 '나(일간)'와 그날 천간의 관계를 이르는 십성 용어예요.</p>` +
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

  /* 오행 분포 5막대 (% 숫자 미노출) */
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

  /* 접이식 원국 + 신살 순화 배지 최대 2개 */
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

  /* 2027년 1·2월 미리보기 + 1월 통째로 보기 */
  const teaserMonths = [1, 2].map(m => {
    const mc = S.calc({ y: 2027, m, d: 15, hh: 12, mi: 0, unknown: true, lon: 127.5, solarTime: false, late: false });
    const mp = mc.pil[1];
    const tg = S.tenGod(myStem, mp.s);
    const btnHtml = m === 1
      ? `<div class="teaser-action"><button type="button" class="mini-btn" id="toggleJanFull" aria-expanded="${janExpanded}">${janExpanded ? '1월 한 장 접기' : '1월 한 장 통째로 보기'}</button></div>`
      : '';
    return `<li class="teaser-item"><div class="teaser-top"><span class="teaser-mon">2027년 ${m}월 · ${S.STEM[mp.s]}${S.BR[mp.b]}월 (15일 기준)</span><span class="teaser-tg">${tg}</span></div><p class="teaser-line">${COPY.monthPreview[tg]}</p>${btnHtml}</li>`;
  }).join('');
  $('yearTeaser').hidden = false;
  $('teaserList').innerHTML = teaserMonths;

  const janWrap = $('janFullWrap');
  janWrap.hidden = !janExpanded;
  if (janExpanded) {
    renderMonthPageInto(janWrap, 2027, 1, myStem, { showCta: false });
  } else {
    janWrap.innerHTML = '';
  }
  const janBtn = $('toggleJanFull');
  if (janBtn) {
    janBtn.addEventListener('click', () => {
      janExpanded = !janExpanded;
      janBtn.setAttribute('aria-expanded', String(janExpanded));
      janBtn.textContent = janExpanded ? '1월 한 장 접기' : '1월 한 장 통째로 보기';
      if (janExpanded) {
        renderMonthPageInto(janWrap, 2027, 1, myStem, { showCta: false });
        janWrap.hidden = false;
      } else {
        janWrap.hidden = true;
        janWrap.innerHTML = '';
      }
    });
  }

  /* 이번 달 한 장 */
  const nowM = new Date();
  renderMonthPageInto($('monthMount'), nowM.getFullYear(), nowM.getMonth() + 1, myStem, { showCta: true });

  $('rNote').textContent = b.unknown
    ? '시각을 넣지 않아 시주를 뺐어요. 방향과 시간은 참고로만 봐 주세요. 방향은 지금 있는 곳을 기준으로 한 산책 제안이에요.'
    : '방향과 시간은 지금 있는 곳을 기준으로 한 산책 제안이에요.';
  $('rBasis').textContent = '시각은 시진(2시간) 가운데 시각으로 계산했어요. 절기와 음력은 천문 계산으로, 일주는 자정에 바뀌는 기준(야자시)으로 계산해요. 주간·월간 달력은 일간과 그날 천간의 관계만 본 가벼운 달력이에요.';
  $('rNotice').textContent = NOTICE;

  renderCard({ b, r, myStem, me, week, today, dayLabel });
  if (daeunSex) renderDaeun(daeunSex); else clearDaeunUI();
  renderNyTeaser();
}

/* ---------- 평생 사주 대운 흐름 (상징 그래프 · 만 나이 · 비자극 단일 색조) ---------- */
function calcFullAge(b, today) {
  let age = today.getFullYear() - b.sy;
  const mDiff = (today.getMonth() + 1) - b.sm;
  if (mDiff < 0 || (mDiff === 0 && today.getDate() < b.sd)) age -= 1;
  return Math.max(0, age);
}
function daeunElScore(el, useEl, supEl, giEl) {
  if (el === useEl) return 100;
  if (el === supEl) return 75;
  if (el === giEl) return 20;
  return 50;
}
function daeunBand(val) {
  if (val >= 75) return '확장·전성';
  if (val >= 58) return '상승·기회';
  if (val >= 42) return '보통·준비';
  return '정리·숨고르기';
}
function clearDaeunUI() {
  $('daeunPickWrap').hidden = false;
  $('daeunResultWrap').hidden = true;
  $('daeunSvgWrap').innerHTML = '';
  $('daeunPills').innerHTML = '';
  $('daeunNowLine').innerHTML = '';
  $('daeunCardImg').removeAttribute('src');
  $('saveDaeunCard').setAttribute('href', '#');
  $('daeunCardWrap').hidden = true;
}
function buildDaeunData(sex) {
  if (!state) return null;
  const { r, b } = state;
  const male = (sex === 'male');
  const d = S.daeun(r, male, r.utc);
  const useEl = r.use;
  const supEl = r.sup;
  const giEl = (r.use + 3) % 5; // 용신을 극하는 오행(忌神)
  const MAX_AGE = 90;
  const today = new Date();
  const nowAge = calcFullAge(b, today);
  const birthYear = b.sy;
  const items = d.list.map((it, idx) => {
    const startAge = it.age;
    const endAge = startAge + 9;
    const sEl = S.STEM_E[it.s];
    const bEl = S.BR_E[it.b];
    const raw = 0.4 * daeunElScore(sEl, useEl, supEl, giEl) + 0.6 * daeunElScore(bEl, useEl, supEl, giEl);
    const y = Math.round(Math.max(18, Math.min(88, raw)));
    const gz = S.STEM[it.s] + S.BR[it.b];
    const gzH = S.STEM_H[it.s] + S.BR_H[it.b];
    const band = daeunBand(y);
    const visEnd = Math.min(MAX_AGE, endAge + 1);
    return { idx, startAge, endAge, visEnd, startYear: birthYear + startAge, endYear: birthYear + endAge, gz, gzH, sEl, bEl, raw: Math.round(raw), y, band };
  }).filter(it => it.startAge < MAX_AGE);
  const cur = items.find(it => nowAge >= it.startAge && nowAge <= it.endAge) || null;
  return { fwd: d.fwd, start: d.start, nowAge, birthYear, maxAge: MAX_AGE, items, cur, useEl, supEl, giEl };
}
function buildDaeunPath(items, xOf, yOf) {
  if (!items.length) return '';
  let path = `M ${xOf(items[0].startAge).toFixed(1)} ${yOf(items[0].y).toFixed(1)}`;
  for (let i = 0; i < items.length; i++) {
    const cur = items[i];
    const next = items[i + 1];
    const segEnd = next ? Math.max(cur.startAge + 1, next.startAge - 1) : cur.visEnd;
    path += ` L ${xOf(segEnd).toFixed(1)} ${yOf(cur.y).toFixed(1)}`;
    if (next) {
      const midStart = segEnd;
      const midEnd = Math.min(next.visEnd, next.startAge + 1);
      const cx = (xOf(midStart) + xOf(midEnd)) / 2;
      path += ` C ${cx.toFixed(1)} ${yOf(cur.y).toFixed(1)}, ${cx.toFixed(1)} ${yOf(next.y).toFixed(1)}, ${xOf(midEnd).toFixed(1)} ${yOf(next.y).toFixed(1)}`;
    }
  }
  return path;
}
function renderDaeun(sex) {
  daeunSex = sex;
  const info = buildDaeunData(sex);
  if (!info) return;
  $('daeunPickWrap').hidden = true;
  $('daeunResultWrap').hidden = false;

  const { fwd, nowAge, maxAge, items, cur } = info;
  const dirLabel = fwd ? '순행' : '역행';
  if (nowAge > maxAge) {
    $('daeunNowLine').innerHTML = `<strong>만 ${nowAge}세</strong> · 현재 제공 범위(9개 대운 · 만 ${maxAge}세까지) 이후 구간이에요 <span class="daeun-dir">(${dirLabel})</span>`;
  } else if (cur) {
    const nth = nowAge - cur.startAge + 1;
    $('daeunNowLine').innerHTML = `<span>지금 · <strong>만 ${nowAge}세</strong> · ${cur.gz}(${cur.gzH}) 대운 ${nth}년차</span><span style="flex-basis:100%">${cur.band} <span class="daeun-dir">(${dirLabel})</span></span>`;
  } else {
    $('daeunNowLine').innerHTML = `<span>지금 · <strong>만 ${nowAge}세</strong></span><span>대운 시작 전(만 ${info.start}세 시작) <span class="daeun-dir">(${dirLabel})</span></span>`;
  }

  const W = 360, H = 232;
  const padL = 74, padR = 14, padT = 26, padB = 42;
  const pW = W - padL - padR, pH = H - padT - padB;
  const xOf = age => padL + (Math.max(0, Math.min(maxAge, age)) / maxAge) * pW;
  const yOf = val => padT + ((100 - val) / 100) * pH;
  const dark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const strokeMain = dark ? '#D9B46A' : '#1B2745';
  const fillSoft = dark ? 'rgba(217, 180, 106, 0.14)' : 'rgba(27, 39, 69, 0.08)';
  const gridCol = dark ? 'rgba(246, 235, 207, 0.16)' : '#e6dfd1';
  const textMut = dark ? '#c2baa9' : '#696054';
  const textInk = dark ? '#f6ebcf' : '#24211d';
  const preFill = dark ? 'rgba(255, 255, 255, 0.07)' : 'rgba(36, 33, 29, 0.06)';
  const bands = [[82, '확장·전성'], [66, '상승·기회'], [50, '보통·준비'], [30, '정리·숨고르기']];

  const firstStart = items.length ? items[0].startAge : 0;
  const preW = Math.max(0, xOf(firstStart) - padL);
  const linePath = buildDaeunPath(items, xOf, yOf);
  const areaPath = items.length
    ? `${linePath} L ${xOf(items[items.length - 1].visEnd).toFixed(1)} ${(padT + pH).toFixed(1)} L ${xOf(items[0].startAge).toFixed(1)} ${(padT + pH).toFixed(1)} Z`
    : '';

  const gridSvg = bands.map(([v, label]) => {
    const yy = yOf(v).toFixed(1);
    return `<line x1="${padL}" y1="${yy}" x2="${W - padR}" y2="${yy}" stroke="${gridCol}" stroke-dasharray="2 3"/>
      <text x="${padL - 6}" y="${(yOf(v) + 3.5).toFixed(1)}" text-anchor="end" font-size="9.5" fill="${textMut}">${label}</text>`;
  }).join('');

  // X축 간지 라벨: 오른쪽 끝이 잘린 짧은 구간(예: 만 89→90세)이 앞 라벨과 붙지 않도록
  // 오른쪽부터 두 글자 폭(≈17) + 최소 여백(9.5) 중심 간격을 지켜 왼쪽으로 밀어 배치
  const gzCx = items.map(it => Math.max(padL + 9.5, Math.min(W - 4 - 9.5, xOf((it.startAge + it.visEnd) / 2))));
  for (let i = gzCx.length - 2; i >= 0; i--) gzCx[i] = Math.min(gzCx[i], gzCx[i + 1] - 26.5);
  const divSvg = items.map((it, i) => {
    const x1 = xOf(it.startAge).toFixed(1);
    const xm = gzCx[i].toFixed(1);
    const isNow = cur && cur.idx === it.idx;
    return `<line x1="${x1}" y1="${padT}" x2="${x1}" y2="${padT + pH}" stroke="${gridCol}" stroke-width="1"/>
      <text x="${xm}" y="${padT + pH + 13}" text-anchor="middle" font-size="8.5" font-weight="${isNow ? '700' : '500'}" fill="${isNow ? strokeMain : textInk}">${it.gz}</text>
      <text x="${xm}" y="${padT + pH + 24}" text-anchor="middle" font-size="8" fill="${textMut}">${it.startAge}</text>`;
  }).join('');

  let nowSvg = '';
  if (nowAge <= maxAge) {
    const nx = xOf(nowAge);
    const ny = cur ? yOf(cur.y) : yOf(50);
    const anchor = nx > W - 72 ? 'end' : (nx < padL + 46 ? 'start' : 'middle');
    nowSvg = `<line x1="${nx.toFixed(1)}" y1="${padT - 2}" x2="${nx.toFixed(1)}" y2="${padT + pH}" stroke="${strokeMain}" stroke-width="1.4" stroke-dasharray="3 3"/>
      <circle cx="${nx.toFixed(1)}" cy="${ny.toFixed(1)}" r="4.5" fill="${strokeMain}" stroke="${dark ? '#1b2745' : '#fffdf7'}" stroke-width="2"/>
      <text x="${nx.toFixed(1)}" y="${padT - 8}" text-anchor="${anchor}" font-size="9.5" font-weight="700" fill="${strokeMain}">지금 · 만 ${nowAge}세</text>`;
  }

  $('daeunSvgWrap').innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="내 사주 대운 흐름 상징 그래프 (만 ${maxAge}세까지)">
    ${preW > 0 ? `<rect x="${padL}" y="${padT}" width="${preW.toFixed(1)}" height="${pH}" fill="${preFill}"/>` : ''}
    ${gridSvg}
    ${divSvg}
    ${areaPath ? `<path d="${areaPath}" fill="${fillSoft}"/>` : ''}
    ${linePath ? `<path d="${linePath}" fill="none" stroke="${strokeMain}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>` : ''}
    ${nowSvg}
    <text x="${W - padR}" y="${H - 4}" text-anchor="end" font-size="8" fill="${textMut}">아래 숫자: 만 나이(세)</text>
  </svg>`;

  $('daeunPills').innerHTML = items.map(it => {
    const isNow = cur && cur.idx === it.idx;
    return `<div class="daeun-pill${isNow ? ' is-now' : ''}">
      <span class="dp-age">${it.startYear}–${it.endYear}<br>만 ${it.startAge}–${it.endAge}세</span>
      <span class="dp-gz">${it.gz}(${it.gzH})</span>
      <span class="dp-band">${it.band}</span>
    </div>`;
  }).join('');

  renderDaeunShareCard(info);
}
function renderDaeunShareCard(info) {
  const c = document.createElement('canvas');
  c.width = 1080; c.height = 1350;
  const ctx = c.getContext('2d');
  const { items, cur, nowAge, maxAge } = info;
  ctx.fillStyle = CARD.paper;
  ctx.fillRect(0, 0, 1080, 1350);

  // 상단 띠 (생년월일·시각·성별 절대 포함 금지)
  ctx.fillStyle = CARD.band;
  ctx.fillRect(0, 0, 1080, 224);
  ctx.fillStyle = '#D9B46A';
  ctx.font = `600 24px ${CARD.text}`;
  ctx.textAlign = 'left';
  ctx.fillText('이번 주 오행 달력 · 상징 그래프', 64, 66);
  ctx.fillStyle = CARD.bandInk;
  ctx.font = `700 54px ${CARD.title}`;
  ctx.fillText('내 사주 대운 흐름', 64, 138);
  ctx.fillStyle = '#D8CFC0';
  ctx.font = `400 25px ${CARD.text}`;
  ctx.fillText('10년 단위 대운은 만세력 계산, 높이는 전통 상징 해석이에요.', 64, 188);

  // 카드 본체 시트
  roundRect(ctx, 56, 260, 968, 860, 28);
  ctx.fillStyle = CARD.sheet;
  ctx.fill();
  ctx.strokeStyle = CARD.line; ctx.lineWidth = 2; ctx.stroke();

  ctx.fillStyle = CARD.ink;
  ctx.font = `700 32px ${CARD.title}`;
  const headText = nowAge > maxAge
    ? `만 ${nowAge}세 · 제공 범위 이후`
    : (cur ? `지금 만 ${nowAge}세 · ${cur.gz}(${cur.gzH}) 대운 · ${cur.band}` : `지금 만 ${nowAge}세 · 대운 시작 전`);
  ctx.fillText(headText, 96, 326);

  // 그래프 영역
  const gx = 216, gy = 382, gw = 764, gh = 408;
  const xOf = age => gx + (Math.max(0, Math.min(maxAge, age)) / maxAge) * gw;
  const yOf = val => gy + ((100 - val) / 100) * gh;
  const bands = [[82, '확장·전성'], [66, '상승·기회'], [50, '보통·준비'], [30, '정리·숨고르기']];

  const firstStart = items.length ? items[0].startAge : 0;
  if (firstStart > 0) {
    ctx.fillStyle = 'rgba(36, 33, 29, 0.06)';
    ctx.fillRect(gx, gy, xOf(firstStart) - gx, gh);
  }
  ctx.textAlign = 'right';
  ctx.font = `500 22px ${CARD.text}`;
  for (const [v, label] of bands) {
    const yy = yOf(v);
    ctx.save();
    ctx.setLineDash([5, 6]);
    ctx.strokeStyle = CARD.line; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(gx, yy); ctx.lineTo(gx + gw, yy); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = CARD.muted;
    ctx.fillText(label, gx - 18, yy + 8);
  }

  // 세로 경계선 + 라벨 (오른쪽 끝 잘린 짧은 구간 라벨이 앞 라벨과 붙지 않도록 최소 간격 확보)
  ctx.textAlign = 'center';
  ctx.font = `700 22px ${CARD.text}`;
  const gzHalfW = ctx.measureText('기해').width / 2;
  const gzCx = items.map(it => Math.max(gx + gzHalfW, Math.min(gx + gw + 20 - gzHalfW, xOf((it.startAge + it.visEnd) / 2))));
  for (let i = gzCx.length - 2; i >= 0; i--) gzCx[i] = Math.min(gzCx[i], gzCx[i + 1] - (gzHalfW * 2 + 24));
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const x1 = xOf(it.startAge);
    const xm = gzCx[i];
    ctx.strokeStyle = '#ebe4d6'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x1, gy); ctx.lineTo(x1, gy + gh); ctx.stroke();
    const isNow = cur && cur.idx === it.idx;
    ctx.fillStyle = isNow ? CARD.band : CARD.ink;
    ctx.font = `${isNow ? '700' : '600'} 22px ${CARD.text}`;
    ctx.fillText(it.gz, xm, gy + gh + 34);
    ctx.fillStyle = CARD.muted;
    ctx.font = `400 18px ${CARD.text}`;
    ctx.fillText(String(it.startAge), xm, gy + gh + 62);
  }

  // 영역 채움 + 단조 계단 곡선 (Canvas Path2D)
  const pathStr = buildDaeunPath(items, xOf, yOf);
  if (pathStr && typeof Path2D !== 'undefined') {
    const pLine = new Path2D(pathStr);
    const last = items[items.length - 1];
    const pArea = new Path2D(`${pathStr} L ${xOf(last.visEnd).toFixed(1)} ${(gy + gh).toFixed(1)} L ${xOf(items[0].startAge).toFixed(1)} ${(gy + gh).toFixed(1)} Z`);
    ctx.fillStyle = 'rgba(27, 39, 69, 0.09)';
    ctx.fill(pArea);
    ctx.strokeStyle = CARD.band; ctx.lineWidth = 6; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.stroke(pLine);
  }

  // 현재 만 나이 마커
  if (nowAge <= maxAge) {
    const nx = xOf(nowAge);
    const ny = cur ? yOf(cur.y) : yOf(50);
    ctx.save();
    ctx.setLineDash([7, 6]);
    ctx.strokeStyle = CARD.band; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(nx, gy - 8); ctx.lineTo(nx, gy + gh); ctx.stroke();
    ctx.restore();
    ctx.beginPath(); ctx.arc(nx, ny, 10, 0, Math.PI * 2);
    ctx.fillStyle = CARD.band; ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = CARD.sheet; ctx.stroke();
    ctx.textAlign = nx > gx + gw - 120 ? 'right' : (nx < gx + 120 ? 'left' : 'center');
    ctx.fillStyle = CARD.band;
    ctx.font = `700 22px ${CARD.text}`;
    ctx.fillText(`만 ${nowAge}세`, nx, gy - 18);
  }

  // 3×3 요약 표 (연도·만 나이·간지·속도)
  ctx.textAlign = 'left';
  items.slice(0, 9).forEach((it, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const bx = 96 + col * 304, by = 886 + row * 72;
    const isNow = cur && cur.idx === it.idx;
    roundRect(ctx, bx, by, 286, 60, 12);
    ctx.fillStyle = isNow ? 'rgba(27, 39, 69, 0.08)' : CARD.wash;
    ctx.fill();
    if (isNow) { ctx.strokeStyle = CARD.band; ctx.lineWidth = 2; ctx.stroke(); }
    ctx.fillStyle = CARD.ink;
    ctx.font = `700 18.5px ${CARD.text}`;
    ctx.fillText(`${it.gz}(${it.gzH}) · ${it.band}`, bx + 14, by + 27);
    ctx.fillStyle = CARD.muted;
    ctx.font = `400 17px ${CARD.text}`;
    ctx.fillText(`만 ${it.startAge}–${it.endAge}세`, bx + 14, by + 49);
  });

  // 하단 고정 안전 문구 (이미지 단독 공유 대비)
  ctx.textAlign = 'left';
  ctx.fillStyle = CARD.soft;
  ctx.font = `400 21px ${CARD.text}`;
  ctx.fillText('과학적 예측이나 결과 보장이 아니며, 건강·돈·관계의 결정을 대신하지 않아요.', 64, 1184);
  ctx.fillText('구간 이름은 좋고 나쁨의 판정이 아니라 그 시기에 어울리는 속도를 뜻해요.', 64, 1218);
  ctx.fillStyle = CARD.muted;
  ctx.font = `600 22px ${CARD.text}`;
  ctx.fillText('생년월일·시각·성별은 담기지 않아요 · dk8shorty-commits.github.io/ohaeng-calendar', 64, 1286);

  const url = c.toDataURL('image/png');
  $('daeunCardImg').src = url;
  $('saveDaeunCard').href = url;
  const sandboxed = isSandboxedNullOrigin();
  $('saveDaeunCard').hidden = sandboxed;
  $('daeunSaveHint').hidden = !sandboxed;
  $('daeunCardWrap').hidden = false;
}

/* ---------- 공유 카드 그리기 (1080×1350, 생년월일 없음) ---------- */
const CARD = {
  paper: '#f4eee0', sheet: '#fffdf7', wash: '#f8f2e5', ink: '#24211d', soft: '#474239', muted: '#696054',
  line: '#ddd3c0', band: '#1B2745', bandInk: '#F6EBCF', ring: '#a79f90',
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
  const C = CARD, L = 60, W = 960, R = L + W;
  const box = (x, y, w, h, fill) => { g.fillStyle = fill; g.fillRect(x, y, w, h); };
  const text = (t, x, y, fill, align = 'left') => { g.fillStyle = fill; g.textAlign = align; g.fillText(t, x, y); };
  const dot = (x, y, r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
  g.textBaseline = 'alphabetic';

  box(0, 0, 1080, 1350, C.paper);
  g.strokeStyle = C.line; g.lineWidth = 2;
  [[16, 24], [8, 12], [0, 0]].forEach(([inset, down]) => {
    g.fillStyle = C.sheet; roundRect(g, L + inset, 66 + down, W - inset * 2, 1212, 14); g.fill(); g.stroke();
  });

  g.save(); roundRect(g, L, 66, W, 1212, 14); g.clip(); box(L, 66, W, 116, C.band); g.restore();
  for (let i = 0; i < 7; i++) {
    const x = L + 20 + (i + 0.5) * ((W - 40) / 7);
    box(x - 10, 44, 6, 42, C.ring); box(x + 4, 44, 6, 42, C.ring);
  }
  g.font = `700 46px ${C.title}`; text('이번 주 오행 달력', L + 48, 145, C.bandInk);
  g.font = `600 32px ${C.text}`; text(`${fmtShort(week[0].date)} – ${fmtShort(week[6].date)}`, R - 48, 143, C.bandInk, 'right');

  const mine = `나는 ${EL_INFO[me].name}(${S.EL_H[me]}) 일간 · ${S.STEM[myStem]}`;
  dot(L + 66, 238, 18, C.el[me][0]);
  fitFont(g, mine, W - 150, 700, 44, C.text); text(mine, L + 100, 254, C.ink);

  const [tc, tcInk] = C.el[today.el];
  const top = 294, H = 384;
  g.globalAlpha = 0.13; box(L + 1, top, W - 2, H, tc); g.globalAlpha = 1;
  box(L + 1, top, 28, H, tc);
  const tag = dayLabel === '오늘' ? '오늘' : '월요일 기준';
  g.font = `700 30px ${C.text}`;
  const tagW = g.measureText(tag).width + 36;
  g.fillStyle = C.band; roundRect(g, L + 66, top + 48, tagW, 50, 8); g.fill();
  text(tag, L + 84, top + 84, C.bandInk);
  g.font = `700 148px ${C.title}`; text(String(today.date.getDate()), L + 60, top + 238, C.ink);
  g.font = `500 34px ${C.text}`; text(`${WD[today.date.getDay()]}요일`, L + 68, top + 298, C.ink);

  const bx = L + 300, bw = R - 48 - bx;
  dot(R - 84, top + 92, 42, tc);
  g.font = `700 40px ${C.text}`; text(S.EL_H[today.el], R - 84, top + 107, tcInk, 'center');
  g.font = `500 34px ${C.text}`; text(today.rel, bx, top + 84, C.ink);
  fitFont(g, today.kw, bw - 110, 700, 56, C.text); text(today.kw, bx, top + 150, C.ink);
  let size = 44, lines;
  do { g.font = `400 ${size}px ${C.text}`; lines = balanceLines(g, today.line, bw); size -= 2; } while (lines.length > 3 && size > 30);
  lines.forEach((t, i) => text(t, bx, top + 226 + i * 62, C.ink));

  const wy = top + H, cw = W / 7;
  week.forEach((w, i) => {
    const x0 = Math.round(L + i * cw), x1 = Math.round(L + (i + 1) * cw), mid = (x0 + x1) / 2;
    const [bg, ink] = C.el[w.el];
    box(x0, wy, x1 - x0, 132, bg);
    g.font = `700 46px ${C.text}`; text(S.EL_H[w.el], mid, wy + 83, ink, 'center');
    if (w.isToday) { g.fillStyle = C.band; roundRect(g, x0 + 12, wy + 148, x1 - x0 - 24, 104, 10); g.fill(); }
    g.font = `700 42px ${C.title}`; text(String(w.date.getDate()), mid, wy + 196, w.isToday ? C.bandInk : C.ink, 'center');
    g.font = `500 26px ${C.text}`; text(`${WD[w.date.getDay()]}요일`, mid, wy + 234, w.isToday ? C.bandInk : C.muted, 'center');
  });

  const cy = wy + 268;
  box(L + 1, cy, W - 2, 132, C.wash); box(L + 1, cy, W - 2, 2, C.line); box(L + 1, cy + 130, W - 2, 2, C.line);
  box(L + W / 2 - 1, cy + 28, 2, 76, C.line);
  [[`${dayLabel} 산책 방향`, EL_INFO[today.dir].dir], ['어울리는 시간', EL_INFO[today.dir].hour]].forEach(([k, v], i) => {
    const x = L + 48 + i * (W / 2 - 4);
    g.font = `500 28px ${C.text}`; text(k, x, cy + 52, C.muted);
    fitFont(g, v, W / 2 - 84, 700, 40, C.text); text(v, x, cy + 102, C.ink);
  });

  const invite = '너의 이번 주는? 생년월일만 넣으면 한 장.';
  fitFont(g, invite, W - 96, 700, 42, C.title); text(invite, L + 48, cy + 200, C.ink);
  [['재미로 보는 참고용 · 결과 보장 아님 · AI 도움으로 쓴 문장', 250], ['입력한 생년월일은 기기 안에서만 계산해요', 292]].forEach(([t, dy]) => {
    fitFont(g, t, W - 96, 400, 28, C.text); text(t, L + 48, cy + dy, C.muted);
  });

  const url = c.toDataURL('image/png');
  $('cardImg').src = url;
  if (isSandboxedNullOrigin()) {
    $('saveCard').hidden = true;
    $('saveCard').setAttribute('href', '#');
    $('saveFallback').hidden = false;
  } else {
    $('saveCard').hidden = false;
    $('saveCard').href = url;
    $('saveFallback').hidden = true;
  }
  $('cardWrap').hidden = false;
}

/* ---------- 2027 정미년 개인화 티저 카드 (결과 화면 하단) ---------- */
function nyYearInfo() {
  const yc = S.calc({ y: 2027, m: 6, d: 15, hh: 12, mi: 0, unknown: true, lon: 127.5, solarTime: false, late: false });
  return { s: yc.pil[0].s, b: yc.pil[0].b };
}
function nyMonths2027(myStem) {
  const out = [];
  for (let m = 1; m <= 12; m++) {
    const mc = S.calc({ y: 2027, m, d: 15, hh: 12, mi: 0, unknown: true, lon: 127.5, solarTime: false, late: false });
    const mp = mc.pil[1];
    out.push({ m, gz: S.STEM[mp.s] + S.BR[mp.b], gzH: S.STEM_H[mp.s] + S.BR_H[mp.b], sEl: S.STEM_E[mp.s], tg: S.tenGod(myStem, mp.s) });
  }
  return out;
}
function buildNyStripSvg(months, r, me) {
  const colW = 28, barW = 15, baseY = 92;
  const W = colW * 12, H = 132;
  const parts = [`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="2027년 1~12월 흐름 미리보기. 1~2월은 무료 공개, 3~12월은 잠금">`];
  months.forEach((mo, i) => {
    const cx = colW * i + colW / 2;
    if (mo.m <= 2) {
      const tier = (mo.sEl === r.use || mo.sEl === r.sup) ? 1 : (mo.sEl === me ? 0.72 : 0.46);
      const h = Math.round(42 * tier) + 18;
      parts.push(`<rect x="${cx - barW / 2}" y="${baseY - h}" width="${barW}" height="${h}" rx="5" fill="${EL_INFO[mo.sEl].color}"/>`);
      parts.push(`<text x="${cx}" y="${baseY - h - 7}" text-anchor="middle" font-size="11" font-weight="700" class="ny-n-ink">${S.EL_H[mo.sEl]}</text>`);
      parts.push(`<text x="${cx}" y="${baseY + 16}" text-anchor="middle" font-size="10.5" font-weight="700" class="ny-n-ink">${mo.m}월</text>`);
      parts.push(`<text x="${cx}" y="${baseY + 30}" text-anchor="middle" font-size="9" class="ny-n-tg">${mo.tg}</text>`);
    } else {
      parts.push(`<rect x="${cx - barW / 2}" y="${baseY - 30}" width="${barW}" height="30" rx="5" class="ny-n-lockbar"/>`);
      parts.push(`<path d="M ${cx - 3.6} ${baseY - 40} v -3 a 3.6 3.6 0 0 1 7.2 0 v 3" class="ny-n-lockstroke"/>`);
      parts.push(`<rect x="${cx - 6}" y="${baseY - 40}" width="12" height="9" rx="2" class="ny-n-lockstroke"/>`);
      parts.push(`<text x="${cx}" y="${baseY + 16}" text-anchor="middle" font-size="10.5" class="ny-n-mute">${mo.m}</text>`);
      parts.push(`<text x="${cx}" y="${baseY + 30}" text-anchor="middle" font-size="8.5" class="ny-n-mute">잠금</text>`);
    }
  });
  parts.push('</svg>');
  return parts.join('');
}
function renderNyTeaser() {
  if (!state) { $('nyTeaser').hidden = true; return; }
  const { r, myStem, me } = state;
  const y = nyYearInfo();
  const yGz = S.STEM[y.s] + S.BR[y.b];
  const yGzH = S.STEM_H[y.s] + S.BR_H[y.b];
  const tg2027 = S.tenGod(myStem, y.s);
  const kw = COPY.year2027Keyword[tg2027];
  $('nyKicker').textContent = `2027 ${yGz}년(${yGzH}) · ${S.STEM[y.s]}(${S.STEM_H[y.s]})이 내게 ‘${tg2027}’`;
  $('nyKeyword').textContent = kw.kw;
  $('nyKeywordSub').textContent = kw.line;
  const months = nyMonths2027(myStem);
  $('nyStrip').innerHTML = buildNyStripSvg(months, r, me);
  $('nyStripNote').textContent = '1·2월은 무료 공개, 3~12월은 36쪽 달력에 담겨 있어요. 막대 높이는 그달 천간 오행이 내게 돕는 기운(용신·희신)인지에 따른 가벼운 표시예요.';
  $('nyTeaser').hidden = (currentTab === 'year');
}

/* ---------- 2027 신년 공유 카드 (1080×1350 · 띠·일간·오행 대표 기운·한 줄 키워드만, 생년월일 없음) ---------- */
const NY_CARD_TITLE = '"Hahmlet", "Noto Serif KR", "Noto Serif CJK KR", "AppleMyungjo", "Batang", Georgia, serif';
const NY_CARD_TEXT = '"Pretendard", "Noto Sans KR", "Noto Sans CJK KR", -apple-system, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
function renderNyShareCard() {
  const { r, myStem, me } = state;
  const y = nyYearInfo();
  const yGz = S.STEM[y.s] + S.BR[y.b];
  const tg2027 = S.tenGod(myStem, y.s);
  const kw = COPY.year2027Keyword[tg2027];
  const c = document.createElement('canvas');
  c.width = 1080; c.height = 1350;
  const g = c.getContext('2d');
  g.textBaseline = 'alphabetic';

  /* 달밤 마당: 밤하늘 그라데이션 + 별 + 달 */
  const sky = g.createLinearGradient(0, 0, 0, 1350);
  sky.addColorStop(0, '#0B1222'); sky.addColorStop(0.52, '#10182B'); sky.addColorStop(1, '#1B2745');
  g.fillStyle = sky; g.fillRect(0, 0, 1080, 1350);
  let seed = 20270101;
  const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  for (let i = 0; i < 110; i++) {
    const x = rnd() * 1080, yy = rnd() * 900, rr = 0.8 + rnd() * 2.2, al = 0.18 + rnd() * 0.5;
    g.fillStyle = `rgba(246, 235, 207, ${al.toFixed(2)})`;
    g.beginPath(); g.arc(x, yy, rr, 0, Math.PI * 2); g.fill();
  }
  const mx = 800, my = 232, mr = 132;
  const halo = g.createRadialGradient(mx, my, mr * 0.7, mx, my, mr * 2.3);
  halo.addColorStop(0, 'rgba(230, 201, 135, 0.30)'); halo.addColorStop(1, 'rgba(230, 201, 135, 0)');
  g.fillStyle = halo; g.beginPath(); g.arc(mx, my, mr * 2.3, 0, Math.PI * 2); g.fill();
  const moon = g.createRadialGradient(mx - 36, my - 40, 16, mx, my, mr);
  moon.addColorStop(0, '#FBF3DC'); moon.addColorStop(0.68, '#EFDCAE'); moon.addColorStop(1, '#D9B46A');
  g.fillStyle = moon; g.beginPath(); g.arc(mx, my, mr, 0, Math.PI * 2); g.fill();

  /* 담장과 달항아리 실루엣 */
  g.fillStyle = '#080E1C';
  g.fillRect(0, 1158, 1080, 192);
  for (let x = 0; x < 1080; x += 90) { g.beginPath(); g.arc(x + 45, 1158, 45, Math.PI, 0); g.fill(); }
  g.fillStyle = '#D9B46A'; g.globalAlpha = 0.5; g.fillRect(0, 1156, 1080, 3); g.globalAlpha = 1;
  g.fillStyle = '#EFE7D6';
  g.beginPath(); g.ellipse(930, 1104, 64, 56, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#D8CFBA';
  g.beginPath(); g.ellipse(930, 1052, 26, 9, 0, 0, Math.PI * 2); g.fill();

  /* 상단 브랜드 */
  g.textAlign = 'left';
  g.fillStyle = '#D9B46A'; g.font = `700 28px ${NY_CARD_TEXT}`;
  g.fillText('이번 주 오행 달력', 80, 100);
  g.textAlign = 'right';
  g.fillStyle = 'rgba(246, 235, 207, 0.85)'; g.font = `600 26px ${NY_CARD_TEXT}`;
  g.fillText('2027 신년 카드', 1000, 100);

  /* 제목 */
  g.textAlign = 'left';
  g.fillStyle = '#F6EBCF'; g.font = `700 112px ${NY_CARD_TITLE}`;
  g.fillText(`2027 ${yGz}년`, 76, 364);
  g.fillStyle = '#D9B46A'; g.font = `600 30px ${NY_CARD_TEXT}`;
  g.fillText(`입춘(2027-02-04)부터 시작하는 ${S.STEM_H[y.s]}${S.BR_H[y.b]}의 해`, 82, 426);

  /* 한지 카드 */
  roundRect(g, 72, 500, 936, 470, 32);
  g.fillStyle = '#F4EFE6'; g.fill();
  g.strokeStyle = 'rgba(217, 180, 106, 0.85)'; g.lineWidth = 3; g.stroke();
  g.fillStyle = '#6B4C10'; g.font = `700 26px ${NY_CARD_TEXT}`;
  g.fillText('2027 한 줄 키워드', 120, 570);
  g.fillStyle = '#24211D';
  fitFont(g, kw.kw, 840, 700, 64, NY_CARD_TITLE);
  g.fillText(kw.kw, 120, 668);
  g.fillStyle = '#433E36';
  let lineSize = 31, lines;
  do { g.font = `400 ${lineSize}px ${NY_CARD_TEXT}`; lines = balanceLines(g, kw.line, 840); lineSize -= 2; } while (lines.length > 3 && lineSize > 24);
  lines.slice(0, 3).forEach((t, i) => g.fillText(t, 120, 742 + i * 46));

  /* 칩 3개: 띠 · 일간 · 오행 대표 기운 */
  const chips = [`${r.animal}띠`, `${S.STEM[myStem]}(${S.STEM_H[myStem]}) · ${EL_INFO[me].name} 일간`, `대표 기운 ${EL_INFO[me].name}(${S.EL_H[me]})`];
  let chipX = 120;
  g.font = `700 25px ${NY_CARD_TEXT}`;
  chips.forEach((t, i) => {
    const tw = g.measureText(t).width;
    const extra = i === 2 ? 34 : 0;
    const w = tw + 40 + extra, h = 54, yy = 872;
    roundRect(g, chipX, yy, w, h, 27);
    g.fillStyle = '#F8F2E5'; g.fill();
    g.strokeStyle = '#DDD3C0'; g.lineWidth = 2; g.stroke();
    if (i === 2) { g.fillStyle = EL_INFO[me].color; g.beginPath(); g.arc(chipX + 27, yy + 27, 9, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#24211D';
    g.fillText(t, chipX + 20 + extra, yy + 36);
    chipX += w + 12;
  });

  /* 하단 문구 (이미지 단독 공유 대비) */
  g.fillStyle = '#F6EBCF'; g.font = `600 30px ${NY_CARD_TEXT}`;
  g.fillText('ohaeng-calendar · 재미로 보는 참고용', 80, 1252);
  g.fillStyle = '#D9B46A'; g.font = `500 26px ${NY_CARD_TEXT}`;
  g.fillText('dk8shorty-commits.github.io/ohaeng-calendar', 80, 1296);

  const url = c.toDataURL('image/png');
  $('nyCardImg').src = url;
  $('nyCardSave').href = url;
  $('nyCardWrap').hidden = false;
  return c;
}
async function onNyShareClick() {
  if (!state) return;
  trackEvent('share_click');
  const c = renderNyShareCard();
  const fileName = '2027-정미년-신년카드.png';
  let fileShareOk = false;
  try {
    if (navigator.share && navigator.canShare && typeof File !== 'undefined' && typeof Blob !== 'undefined') {
      const probe = new File([new Blob(['x'], { type: 'image/png' })], 'p.png', { type: 'image/png' });
      fileShareOk = !!navigator.canShare({ files: [probe] });
    }
  } catch (_) { fileShareOk = false; }
  if (fileShareOk) {
    try {
      const blob = await new Promise(res => { try { c.toBlob(res, 'image/png'); } catch (_) { res(null); } });
      if (blob) {
        const file = new File([blob], fileName, { type: 'image/png' });
        if (navigator.canShare({ files: [file] })) {
          $('nyShareMsg').textContent = '공유 창을 여는 중이에요…';
          await navigator.share({ files: [file], title: '2027 정미년 신년 카드' });
          $('nyShareMsg').textContent = '공유 창을 열었어요. 카드에는 생년월일·출생시간이 담기지 않아요.';
          return;
        }
      }
    } catch (err) {
      if (err && err.name === 'AbortError') { $('nyShareMsg').textContent = '공유를 취소했어요. 아래 카드로 저장할 수 있어요.'; return; }
    }
  }
  try { $('nyCardSave').click(); } catch (_) {}
  $('nyShareMsg').textContent = '신년 카드를 내려받았어요. 카드에는 생년월일·출생시간이 담기지 않아요.';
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
  renderProductPitch();
  replaceNav('scr-home');

  window.addEventListener('popstate', e => {
    inHistoryPop = true;
    try {
      const view = (e.state && typeof e.state.view === 'string') ? e.state.view : 'scr-home';
      lastNavKey = view;
      applyNavKey(view);
    } finally {
      inHistoryPop = false;
    }
  });

  $('goInput').onclick = () => { trackEvent('hero_cta'); pendingTab = null; resetForm(); show('scr-input'); };
  $('backHome').onclick = () => show('scr-home');
  $('calSolar').onclick = () => setCal('solar');
  $('calLunar').onclick = () => setCal('lunar');
  $('bunknown').onchange = syncUnknown;
  $('birthForm').addEventListener('submit', submit);
  $('copyLink').onclick = copyShareLink;
  $('again').onclick = () => { clearState(); pendingTab = null; resetForm(); show('scr-input'); };
  $('toDaeunFromToday').onclick = () => {
    switchTab('year');
    try { $('daeunCard').scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (_) {}
  };
  $('daeunMale').onclick = () => renderDaeun('male');
  $('daeunFemale').onclick = () => renderDaeun('female');
  $('daeunToggleSex').onclick = () => renderDaeun(daeunSex === 'male' ? 'female' : 'male');
  $('daeunClear').onclick = () => { daeunSex = null; clearDaeunUI(); };
  if (window.matchMedia) {
    try {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      const onTheme = () => { if (daeunSex && state) renderDaeun(daeunSex); };
      if (mq.addEventListener) mq.addEventListener('change', onTheme);
      else if (mq.addListener) mq.addListener(onTheme);
    } catch (_) {}
  }
  $('toMonthFromToday').onclick = () => switchTab('month');
  $('plusToMonth').onclick = () => switchTab('month');
  $('plusBack').onclick = () => switchTab('today');
  $('wouldBuy').onclick = () => show('scr-thanks');
  $('tooPricey').onclick = () => show('scr-thanks');
  $('thanksBack').onclick = () => switchTab('month');
  $('minorBack').onclick = () => { clearState(); pendingTab = null; resetForm(); show('scr-home'); };

  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.dataset.tab === 'year') trackEvent('tab_2027');
      switchTab(btn.dataset.tab);
    });
  });
  $('littlyBuyBtn').addEventListener('click', () => trackEvent('buy_click'));
  $('yearStickyBuy').addEventListener('click', () => trackEvent('buy_click'));
  $('nySampleBtn').addEventListener('click', () => trackEvent('sample_click'));
  $('yearStickySample').addEventListener('click', () => trackEvent('sample_click'));
  $('sampleHtmlBtn').addEventListener('click', () => trackEvent('sample_click'));
  $('samplePdfBtn').addEventListener('click', () => trackEvent('sample_click'));
  $('nyShareBtn').addEventListener('click', onNyShareClick);
  $('nyOpen2027').addEventListener('click', () => { trackEvent('tab_2027'); switchTab('year'); });
  bindScrollTracking();
  bindTermHelp();
  syncUnknown();

  /* 라이브 GitHub Pages에서만 무쿠키 익명 방문 집계 (생년월일·시각 미전송, 미니앱·로컬 제외) */
  try {
    if (window.location.hostname === 'dk8shorty-commits.github.io') {
      const safePath = incomingSrc ? `/ohaeng-calendar/?src=${incomingSrc}` : '/ohaeng-calendar/';
      window.goatcounter = {
        no_onload: true,
        allow_local: false,
        path: safePath,
        referrer: incomingSrc ? `src:${incomingSrc}` : document.referrer,
      };
      const gc = document.createElement('script');
      gc.dataset.goatcounter = 'https://ohaengcal.goatcounter.com/count';
      gc.async = true;
      gc.src = 'https://gc.zgo.at/count.js';
      gcLoading = true;
      gc.onload = () => {
        gcLoading = false;
        try {
          if (window.goatcounter && typeof window.goatcounter.count === 'function') {
            window.goatcounter.count({ path: safePath, title: '이번 주 오행 달력' });
            while (gcEventQueue.length) {
              const key = gcEventQueue.shift();
              window.goatcounter.count({ path: key, title: key, event: true });
            }
          }
        } catch (_) {}
      };
      gc.onerror = () => { gcLoading = false; gcEventQueue.length = 0; };
      document.head.appendChild(gc);
    }
  } catch (_) {}
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
