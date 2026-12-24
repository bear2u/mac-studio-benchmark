const ALBUMS = [
  {
    id: "sb001", catalog: "SB-001", title: "밤의 끝에서", artist: "이선율",
    genre: "재즈", year: 2024, price: 38000, label: "SIDE B", pressing: "180g / 500매 한정",
    duration: "38:42", featured: true,
    desc: "새벽 2시의 공기, 꺼져가는 가로등, 그리고 한 번 더 돌려야 하는 A면 마지막 트랙. 서울의 밤을 느리게 재편한 다섯 개의 즉흥을 담았습니다.",
    tracks: ["가로등 아래서 06:12", "밤의 끝에서 07:48", "낯선 택시 05:30", "마지막 잔 09:04", "해가 뜨기 전 10:08"],
    art: `<svg viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg"><rect width="400" height="400" fill="#111a2c"/><circle cx="255" cy="142" r="86" fill="#e8571c"/><circle cx="255" cy="142" r="118" fill="none" stroke="#e8571c" stroke-width="1" opacity="0.6"/><circle cx="255" cy="142" r="150" fill="none" stroke="#f3eee2" stroke-width="0.8" opacity="0.35"/><circle cx="255" cy="142" r="184" fill="none" stroke="#f3eee2" stroke-width="0.6" opacity="0.2"/><path d="M0 268 H400" stroke="#f3eee2" stroke-width="1" opacity="0.5"/><rect y="268" width="400" height="132" fill="#0b101c"/><g stroke="#f3eee2" stroke-width="0.8" opacity="0.55"><path d="M0 292 H400"/><path d="M0 312 H400"/><path d="M0 332 H400"/><path d="M0 352 H400"/></g><text x="30" y="60" fill="#f3eee2" font-family="Georgia,serif" font-size="13" letter-spacing="4">SIDE B RECORDS</text><text x="30" y="330" fill="#f3eee2" font-family="Georgia,serif" font-size="34" font-weight="bold">밤의 끝에서</text><text x="30" y="366" fill="#e8571c" font-family="monospace" font-size="12" letter-spacing="2">LEE SEON-YUL / SB-001</text></svg>`
  },
  {
    id: "sb002", catalog: "SB-002", title: "오렌지 카운티 정오", artist: "더 블루아워",
    genre: "인디록", year: 2023, price: 32000, label: "LOW TIDE", pressing: "180g / 재발매",
    duration: "41:15",
    desc: "낮 열두 시의 뜨거운 아스팔트와 카세트 테이프의 마모된 소리. 기타 리프가 직선으로 내리꽂히는 여름의 기록.",
    tracks: ["정오의 신호 03:22", "오렌지 카운티 04:10", "창문을 열면 03:48", "느린 차선 05:02", "그늘 04:16", "다시 정오 06:11"],
    art: `<svg viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg"><rect width="400" height="400" fill="#e8571c"/><circle cx="200" cy="176" r="118" fill="#f6e9cf"/><path d="M0 260 H400 V400 H0 Z" fill="#171614"/><g fill="#f6e9cf"><rect x="0" y="274" width="400" height="10"/><rect x="0" y="298" width="400" height="6"/><rect x="0" y="320" width="400" height="3"/></g><g fill="#171614" opacity="0.35"><circle cx="40" cy="48" r="4"/><circle cx="72" cy="48" r="4"/><circle cx="104" cy="48" r="4"/><circle cx="328" cy="48" r="4"/><circle cx="360" cy="48" r="4"/><circle cx="40" cy="80" r="4"/><circle cx="72" cy="80" r="4"/><circle cx="328" cy="80" r="4"/></g><text x="26" y="58" fill="#171614" font-family="Georgia,serif" font-size="90" font-weight="bold">02</text><text x="26" y="364" fill="#f6e9cf" font-family="Georgia,serif" font-size="28" font-weight="bold">오렌지 카운티 정오</text><text x="28" y="386" fill="#e8571c" font-family="monospace" font-size="10" letter-spacing="2">THE BLUE HOUR / 2023</text></svg>`
  },
  {
    id: "sb003", catalog: "SB-003", title: "정전된 도시", artist: "노이즈 클럽",
    genre: "일렉트로닉", year: 2025, price: 42000, label: "STATIC", pressing: "180g / 클리어 오렌지",
    duration: "44:08",
    desc: "전기가 끊긴 뒤에야 들리는 도시의 고주파. 아날로그 신스와 현장 녹음이 충돌하는 여섯 개의 어두운 루프.",
    tracks: ["송전 실패 06:40", "정전된 도시 07:12", "비상등 05:55", "주파수 08:01", "암흑 구역 07:30", "재가동 08:50"],
    art: `<svg viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg"><rect width="400" height="400" fill="#141414"/><g stroke="#3a3a3a" stroke-width="0.7"><path d="M0 80 H400"/><path d="M0 160 H400"/><path d="M0 240 H400"/><path d="M0 320 H400"/><path d="M80 0 V400"/><path d="M160 0 V400"/><path d="M240 0 V400"/><path d="M320 0 V400"/></g><polyline points="0,210 36,210 52,150 70,270 92,120 112,290 134,180 158,240 180,96 206,306 228,164 252,250 276,130 300,280 326,190 350,220 374,170 400,210" fill="none" stroke="#e8571c" stroke-width="5" stroke-linejoin="round"/><g fill="#f3eee2" opacity="0.85"><rect x="32" y="48" width="14" height="6"/><rect x="60" y="48" width="14" height="6"/><rect x="88" y="48" width="14" height="6"/><rect x="310" y="340" width="14" height="6"/><rect x="338" y="340" width="14" height="6"/></g><text x="26" y="42" fill="#f3eee2" font-family="monospace" font-size="11" letter-spacing="3">NOISE CLUB / SB-003</text><text x="26" y="378" fill="#f3eee2" font-family="Georgia,serif" font-size="32" font-weight="bold">정전된 도시</text></svg>`
  },
  {
    id: "sb004", catalog: "SB-004", title: "종이 위의 비", artist: "한소진",
    genre: "포크", year: 2022, price: 29000, label: "HANOK", pressing: "180g / 종이 재킷",
    duration: "34:26",
    desc: "접은 종이 한 장에 적은 열두 줄의 시. 통기타와 피아노만으로 완성한, 비 오는 날에만 꺼내 듣는 작은 음반.",
    tracks: ["종이 접기 03:10", "비의 무게 04:22", "창가의 의자 03:45", "우산 없이 04:58", "마른 종이 03:02", "내일 비 05:14"],
    art: `<svg viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg"><rect width="400" height="400" fill="#efe7d6"/><rect x="18" y="18" width="364" height="364" fill="none" stroke="#171614" stroke-width="1.2"/><g stroke="#171614" stroke-width="1.1" opacity="0.65"><line x1="60" y1="40" x2="30" y2="140"/><line x1="110" y1="30" x2="70" y2="160"/><line x1="160" y1="50" x2="128" y2="145"/><line x1="220" y1="35" x2="190" y2="130"/><line x1="280" y1="45" x2="245" y2="165"/><line x1="340" y1="30" x2="305" y2="140"/><line x1="380" y1="60" x2="350" y2="150"/><line x1="90" y1="190" x2="50" y2="290"/><line x1="150" y1="180" x2="118" y2="275"/><line x1="300" y1="200" x2="262" y2="310"/></g><circle cx="312" cy="238" r="46" fill="#e8571c"/><path d="M18 296 L184 218 L382 296 L382 382 L18 382 Z" fill="#f8f4ea" stroke="#171614" stroke-width="1.2"/><path d="M184 218 L184 382" stroke="#171614" stroke-width="0.8" opacity="0.4"/><text x="38" y="340" fill="#171614" font-family="Georgia,serif" font-size="30" font-weight="bold">종이 위의 비</text><text x="38" y="366" fill="#e8571c" font-family="monospace" font-size="11" letter-spacing="2">HAN SO-JIN / SB-004</text></svg>`
  },
  {
    id: "sb005", catalog: "SB-005", title: "라디오 정류장", artist: "삼거리 밴드",
    genre: "인디록", year: 2024, price: 35000, label: "SAMGORI", pressing: "180g / 45RPM",
    duration: "39:54",
    desc: "버스를 기다리며 들었던 심야 라디오의 노이즈. 네 명이 한 방에서 녹음한, 편집 없는 라이브 사운드.",
    tracks: ["정류장 04:02", "주파수 98.7 03:36", "심야 방송 05:18", "삼거리 04:44", "안내 방송 03:20", "막차 05:12"],
    art: `<svg viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg"><rect width="400" height="400" fill="#d9d1bc"/><rect x="34" y="112" width="332" height="196" fill="#171614"/><rect x="50" y="130" width="168" height="112" fill="#f3eee2"/><g stroke="#171614" stroke-width="1"><path d="M50 154 H218"/><path d="M50 178 H218"/><path d="M50 202 H218"/></g><line x1="134" y1="130" x2="134" y2="242" stroke="#e8571c" stroke-width="4"/><circle cx="284" cy="186" r="66" fill="#2b2925" stroke="#f3eee2" stroke-width="2"/><circle cx="284" cy="186" r="42" fill="none" stroke="#e8571c" stroke-width="3"/><circle cx="284" cy="186" r="8" fill="#e8571c"/><g fill="#e8571c"><circle cx="60" cy="268" r="3"/><circle cx="76" cy="268" r="3"/><circle cx="92" cy="268" r="3"/><circle cx="108" cy="268" r="3"/></g><text x="34" y="60" fill="#171614" font-family="Georgia,serif" font-size="30" font-weight="bold">라디오 정류장</text><text x="34" y="86" fill="#e8571c" font-family="monospace" font-size="11" letter-spacing="2">SAMGORI BAND / SB-005</text><text x="34" y="348" fill="#171614" font-family="monospace" font-size="11" letter-spacing="2">FM 98.7 MHz — ALL NIGHT</text></svg>`
  },
  {
    id: "sb006", catalog: "SB-006", title: "느린 궤도", artist: "문우주",
    genre: "앰비언트", year: 2025, price: 46000, label: "ORBIT", pressing: "180g / 2LP 게이트폴드",
    duration: "52:30",
    desc: "거의 움직이지 않는 음들의 느린 공전. 하루 동안 같은 자리에 두고 들어도 매번 다른 결이 열리는 환경 음악.",
    tracks: ["궤도 진입 11:20", "무중력 13:04", "느린 궤도 14:12", "귀환 13:54"],
    art: `<svg viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg"><rect width="400" height="400" fill="#13282b"/><g fill="none" stroke="#f3eee2" opacity="0.45"><circle cx="200" cy="200" r="46" stroke-width="0.9"/><circle cx="200" cy="200" r="82" stroke-width="0.9"/><circle cx="200" cy="200" r="122" stroke-width="0.9"/><circle cx="200" cy="200" r="166" stroke-width="0.9"/></g><ellipse cx="200" cy="200" rx="170" ry="64" fill="none" stroke="#e8571c" stroke-width="1.5" transform="rotate(-24 200 200)"/><circle cx="200" cy="200" r="34" fill="#e8571c"/><circle cx="330" cy="136" r="7" fill="#f3eee2"/><path d="M64 92 V112 M54 102 H74" stroke="#f3eee2" stroke-width="1.4"/><text x="28" y="46" fill="#f3eee2" font-family="monospace" font-size="11" letter-spacing="3">MOON WOO-JU / SB-006</text><text x="28" y="366" fill="#f3eee2" font-family="Georgia,serif" font-size="32" font-weight="bold">느린 궤도</text></svg>`
  },
  {
    id: "sb007", catalog: "SB-007", title: "붉은 트램", artist: "최민서 트리오",
    genre: "재즈", year: 2021, price: 39000, label: "SIDE B", pressing: "180g / 아카이브",
    duration: "40:18",
    desc: "오래된 트램이 언덕을 오를 때의 리듬을 피아노 트리오로 옮겼다. 절제된 연주와 따뜻한 아날로그 잔향.",
    tracks: ["출발 05:40", "붉은 트램 06:22", "정거장 04:58", "언덕 위 07:14", "종착역 06:32", "빈 객차 09:32"],
    art: `<svg viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg"><rect width="400" height="400" fill="#c74a26"/><rect x="104" y="52" width="192" height="264" fill="#f3eee2"/><rect x="104" y="52" width="192" height="44" fill="#171614"/><rect x="122" y="116" width="68" height="74" fill="#e8571c"/><rect x="210" y="116" width="68" height="74" fill="#e8571c"/><rect x="122" y="206" width="156" height="52" fill="#171614"/><circle cx="146" cy="298" r="18" fill="#171614"/><circle cx="254" cy="298" r="18" fill="#171614"/><path d="M104 316 L0 400 M296 316 L400 400" stroke="#171614" stroke-width="3"/><path d="M0 354 H400" stroke="#171614" stroke-width="1" opacity="0.5"/><text x="26" y="46" fill="#f3eee2" font-family="monospace" font-size="11" letter-spacing="2">CHOI MIN-SEO TRIO</text><text x="28" y="382" fill="#f3eee2" font-family="Georgia,serif" font-size="30" font-weight="bold">붉은 트램</text></svg>`
  },
  {
    id: "sb008", catalog: "SB-008", title: "여름의 잔해", artist: "파도소리",
    genre: "슈게이즈", year: 2023, price: 34000, label: "WAVE", pressing: "180g / 오렌지 스모크",
    duration: "47:06",
    desc: "겹겹이 쌓인 기타 벽과 파도 소리 사이로 번지는 빛. 계절이 지나간 자리에 남은 소리를 모은 두 장째 정규반.",
    tracks: ["잔해 08:12", "백열 07:40", "여름의 끝 06:58", "파도소리 09:20", "소멸 08:44", "남은 빛 06:12"],
    art: `<svg viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg"><rect width="400" height="400" fill="#f4e5cf"/><circle cx="276" cy="122" r="74" fill="#e8571c" opacity="0.9"/><circle cx="276" cy="122" r="104" fill="#e8571c" opacity="0.22"/><path d="M0 208 Q100 176 200 208 T400 208 V400 H0 Z" fill="#e8a06a" opacity="0.75"/><path d="M0 250 Q100 220 200 250 T400 250 V400 H0 Z" fill="#171614" opacity="0.85"/><path d="M0 298 Q100 272 200 298 T400 298 V400 H0 Z" fill="#e8571c"/><g fill="#171614" opacity="0.45"><circle cx="44" cy="52" r="2"/><circle cx="88" cy="84" r="2"/><circle cx="140" cy="48" r="2"/><circle cx="58" cy="140" r="2"/><circle cx="360" cy="300" r="2"/><circle cx="320" cy="344" r="2"/></g><text x="28" y="64" fill="#171614" font-family="Georgia,serif" font-size="30" font-weight="bold">여름의 잔해</text><text x="28" y="88" fill="#171614" font-family="monospace" font-size="11" letter-spacing="2">PARADOSORI / SB-008</text></svg>`
  },
  {
    id: "sb009", catalog: "SB-009", title: "무역항의 밤", artist: "항구의 사람들",
    genre: "포크", year: 2026, price: 37000, label: "HARBOR", pressing: "180g / 신보",
    duration: "36:50",
    desc: "컨테이너 크레인 아래서 일하는 사람들의 저녁. 담담한 보컬과 금속성 현악이 부두의 수면 위에 내려앉는다.",
    tracks: ["하역 04:30", "무역항의 밤 05:12", "등대 04:04", "컨테이너 06:18", "야근 05:26", "귀항 05:40"],
    art: `<svg viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg"><rect width="400" height="400" fill="#1c2433"/><g stroke="#f3eee2" stroke-width="2" fill="none"><path d="M320 40 V240"/><path d="M320 40 H96"/><path d="M320 70 H140"/><path d="M96 40 V110"/></g><rect x="36" y="240" width="104" height="52" fill="#e8571c"/><rect x="146" y="212" width="124" height="80" fill="#f3eee2"/><rect x="276" y="232" width="92" height="60" fill="#e8571c"/><g stroke="#171614" stroke-width="1"><path d="M36 264 H140"/><path d="M146 240 H270"/><path d="M146 266 H270"/><path d="M276 256 H368"/></g><g fill="#e8571c" opacity="0.7"><rect x="36" y="312" width="104" height="4"/><rect x="146" y="330" width="124" height="3"/><rect x="276" y="316" width="92" height="4"/><rect x="60" y="348" width="160" height="2"/><rect x="200" y="366" width="140" height="3"/></g><text x="28" y="60" fill="#f3eee2" font-family="Georgia,serif" font-size="30" font-weight="bold">무역항의 밤</text><text x="28" y="86" fill="#e8571c" font-family="monospace" font-size="11" letter-spacing="2">PEOPLE OF THE HARBOR / SB-009</text></svg>`
  },
  {
    id: "sb010", catalog: "SB-010", title: "스피커 No.5", artist: "DJ 회색",
    genre: "일렉트로닉", year: 2024, price: 44000, label: "STATIC", pressing: "180g / 더블 12인치",
    duration: "49:32",
    desc: "다섯 개의 스피커로 쌓은 저역의 건축. 클럽의 바닥을 울리던 사운드 시스템을 그대로 LP에 옮겨 담았다.",
    tracks: ["스피커 No.5 08:40", "저역 09:12", "혼합 07:56", "되먹임 08:24", "출력 07:18", "잔향 08:02"],
    art: `<svg viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg"><rect width="400" height="400" fill="#f3eee2"/><rect x="52" y="36" width="296" height="328" fill="#171614"/><circle cx="200" cy="200" r="112" fill="#2a2926" stroke="#f3eee2" stroke-width="2"/><circle cx="200" cy="200" r="82" fill="#e8571c"/><circle cx="200" cy="200" r="54" fill="#171614"/><circle cx="200" cy="200" r="28" fill="#f3eee2"/><circle cx="200" cy="200" r="10" fill="#e8571c"/><rect x="0" y="304" width="400" height="52" fill="#e8571c" transform="rotate(-8 200 330)"/><text x="28" y="342" fill="#171614" font-family="Georgia,serif" font-size="36" font-weight="bold" transform="rotate(-8 200 330)">NO.5</text><text x="72" y="76" fill="#f3eee2" font-family="monospace" font-size="11" letter-spacing="2">DJ HOESAEK / SB-010</text></svg>`
  }
];

const FEATURED = ALBUMS.find(a => a.featured) || ALBUMS[0];
const GENRES = ["전체", ...new Set(ALBUMS.map(a => a.genre))];
const STORAGE_KEY = "sideb_records_cart_v1";
const FREE_SHIPPING = 50000;
const SHIPPING_FEE = 3000;

const state = {
  query: "",
  genre: "전체",
  sort: "default",
  cart: loadCart()
};

const el = {
  searchInput: document.getElementById("searchInput"),
  clearSearch: document.getElementById("clearSearch"),
  cartBtn: document.getElementById("cartBtn"),
  cartCount: document.getElementById("cartCount"),
  heroVisual: document.getElementById("heroVisual"),
  heroDetail: document.getElementById("heroDetail"),
  heroAdd: document.getElementById("heroAdd"),
  genreList: document.getElementById("genreList"),
  sortSelect: document.getElementById("sortSelect"),
  resetBtn: document.getElementById("resetBtn"),
  albumGrid: document.getElementById("albumGrid"),
  resultCount: document.getElementById("resultCount"),
  emptyState: document.getElementById("emptyState"),
  emptyReset: document.getElementById("emptyReset"),
  modalBackdrop: document.getElementById("modalBackdrop"),
  modal: document.getElementById("modal"),
  modalEyebrow: document.getElementById("modalEyebrow"),
  modalTitle: document.getElementById("modalTitle"),
  modalClose: document.getElementById("modalClose"),
  modalBody: document.getElementById("modalBody"),
  toast: document.getElementById("toast")
};

let lastFocused = null;
let toastTimer = null;

function money(n) { return Number(n).toLocaleString("ko-KR"); }
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function getAlbum(id) { return ALBUMS.find(a => a.id === id); }

function loadCart() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(raw)) return [];
    return raw
      .filter(item => item && getAlbum(item.id) && Number.isInteger(item.qty) && item.qty > 0)
      .map(item => ({ id: item.id, qty: Math.min(item.qty, 99) }));
  } catch (e) {
    return [];
  }
}

function saveCart() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state.cart)); } catch (e) {}
}

function cartSummary() {
  let count = 0, subtotal = 0;
  for (const item of state.cart) {
    const album = getAlbum(item.id);
    if (!album) continue;
    count += item.qty;
    subtotal += album.price * item.qty;
  }
  const shipping = subtotal === 0 ? 0 : (subtotal >= FREE_SHIPPING ? 0 : SHIPPING_FEE);
  return { count, subtotal, shipping, total: subtotal + shipping };
}

function updateCartCount() {
  el.cartCount.textContent = String(cartSummary().count);
}

function toast(message) {
  el.toast.textContent = message;
  el.toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.toast.classList.remove("show"), 2600);
}

function addToCart(id, qty = 1) {
  const album = getAlbum(id);
  if (!album) return;
  const existing = state.cart.find(item => item.id === id);
  if (existing) {
    existing.qty = Math.min(existing.qty + qty, 99);
  } else {
    state.cart.push({ id, qty });
  }
  saveCart();
  updateCartCount();
  toast(`「${album.title}」 장바구니에 담았습니다`);
}

function changeQty(id, delta) {
  const item = state.cart.find(i => i.id === id);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) {
    state.cart = state.cart.filter(i => i.id !== id);
  } else {
    item.qty = Math.min(item.qty, 99);
  }
  saveCart();
  updateCartCount();
}

function removeFromCart(id) {
  state.cart = state.cart.filter(i => i.id !== id);
  saveCart();
  updateCartCount();
}

function renderHero() {
  el.heroVisual.innerHTML = `
    <div class="hero-sleeve-wrap">
      <div class="hero-disc vinyl" style="--label:#e8571c"><span class="vinyl-label-text">SIDE B / 33⅓</span></div>
      <div class="hero-sleeve">${FEATURED.art}</div>
      <span class="hero-sticker">LIMITED 500</span>
    </div>`;
}

function renderGenres() {
  el.genreList.innerHTML = GENRES.map(g =>
    `<button type="button" class="genre-chip${state.genre === g ? " active" : ""}" data-genre="${escapeHtml(g)}" aria-pressed="${state.genre === g}">${escapeHtml(g)}</button>`
  ).join("");
}

function getFilteredAlbums() {
  const q = state.query.trim().toLowerCase();
  let list = ALBUMS.filter(album => {
    if (state.genre !== "전체" && album.genre !== state.genre) return false;
    if (q && !(album.title.toLowerCase().includes(q) || album.artist.toLowerCase().includes(q))) return false;
    return true;
  });
  if (state.sort === "price-asc") list = [...list].sort((a, b) => a.price - b.price);
  if (state.sort === "price-desc") list = [...list].sort((a, b) => b.price - a.price);
  return list;
}

function renderGrid() {
  const list = getFilteredAlbums();
  el.resultCount.textContent = String(list.length);
  el.albumGrid.innerHTML = list.map(album => `
    <article class="card">
      <div class="card-art-wrap" data-open="${album.id}" tabindex="0" role="button" aria-label="${escapeHtml(album.title)} 상세 보기">
        <div class="card-disc vinyl" style="--label:${album.id === "sb003" || album.id === "sb010" ? "#e8571c" : "#d8a13a"}"></div>
        <div class="card-art">${album.art}</div>
        <span class="card-no">${album.catalog}</span>
      </div>
      <div class="card-head">
        <span class="card-genre">${escapeHtml(album.genre)}</span>
        <span class="card-year">${album.year}</span>
      </div>
      <h3 class="card-title" data-open="${album.id}">${escapeHtml(album.title)}</h3>
      <p class="card-artist">${escapeHtml(album.artist)}</p>
      <div class="card-bottom">
        <span class="card-price">₩${money(album.price)}</span>
        <button type="button" class="card-add" data-add="${album.id}">담기 +</button>
      </div>
    </article>`).join("");
  el.emptyState.hidden = list.length > 0;
  el.resetBtn.hidden = !(state.query.trim() || state.genre !== "전체" || state.sort !== "default");
  el.clearSearch.hidden = !state.query;
}

function resetFilters() {
  state.query = "";
  state.genre = "전체";
  state.sort = "default";
  el.searchInput.value = "";
  el.sortSelect.value = "default";
  renderGenres();
  renderGrid();
}

function openModal(eyebrow, title, html) {
  if (el.modalBackdrop.hidden) lastFocused = document.activeElement;
  el.modalEyebrow.textContent = eyebrow;
  el.modalTitle.textContent = title;
  el.modalBody.innerHTML = html;
  el.modalBackdrop.hidden = false;
  document.body.classList.add("modal-open");
  el.modalBody.scrollTop = 0;
  el.modalClose.focus();
}

function closeModal() {
  if (el.modalBackdrop.hidden) return;
  el.modalBackdrop.hidden = true;
  document.body.classList.remove("modal-open");
  el.modalBody.innerHTML = "";
  if (lastFocused && typeof lastFocused.focus === "function") lastFocused.focus();
}

function showDetail(id) {
  const album = getAlbum(id);
  if (!album) return;
  const tracks = album.tracks.map((t, i) => {
    const parts = t.split(" ");
    const time = parts.pop();
    return `<li><span><span>${String(i + 1).padStart(2, "0")}</span>${escapeHtml(parts.join(" "))}</span><span>${escapeHtml(time)}</span></li>`;
  }).join("");
  openModal(`SIDE B / ${album.catalog}`, `${album.title} 상세 정보`, `
    <div class="detail-layout">
      <div class="detail-art-wrap">
        <div class="detail-disc vinyl" style="--label:#e8571c"><span class="vinyl-label-text">SIDE A / ${album.catalog}</span></div>
        <div class="detail-art">${album.art}</div>
      </div>
      <div>
        <p class="detail-genre">${escapeHtml(album.genre)} · ${album.year} · ${escapeHtml(album.label)}</p>
        <h3 class="detail-title">${escapeHtml(album.title)}</h3>
        <p class="detail-artist">${escapeHtml(album.artist)}</p>
        <p class="detail-desc">${escapeHtml(album.desc)}</p>
        <table class="spec-table"><tbody>
          <tr><th>카탈로그</th><td>${album.catalog}</td></tr>
          <tr><th>포맷</th><td>12" LP / ${escapeHtml(album.pressing)}</td></tr>
          <tr><th>재생시간</th><td>${escapeHtml(album.duration)}</td></tr>
          <tr><th>장르</th><td>${escapeHtml(album.genre)}</td></tr>
        </tbody></table>
        <ul class="tracklist">${tracks}</ul>
        <div class="detail-buy">
          <div class="detail-price">₩${money(album.price)}</div>
          <button type="button" class="btn btn-orange" data-action="add" data-id="${album.id}">장바구니 담기 +</button>
        </div>
      </div>
    </div>`);
}

function showCart() {
  const summary = cartSummary();
  if (state.cart.length === 0) {
    openModal("CART / 장바구니", "장바구니가 비어 있습니다", `
      <div class="cart-empty">
        <p class="cart-empty-mark">∅</p>
        <h3>아직 담은 음반이 없습니다</h3>
        <p>마음에 드는 음반을 찾아 장바구니에 담아보세요.</p>
        <button type="button" class="btn btn-dark" data-action="continue">컬렉션 보러가기</button>
      </div>`);
    return;
  }
  const rows = state.cart.map(item => {
    const album = getAlbum(item.id);
    return `<div class="cart-row">
      <div class="mini-art">${album.art}</div>
      <div>
        <p class="cart-row-title">${escapeHtml(album.title)}</p>
        <p class="cart-row-meta">${escapeHtml(album.artist)} · ${album.catalog} · ₩${money(album.price)}</p>
        <p class="cart-row-price">₩${money(album.price * item.qty)}</p>
      </div>
      <div class="cart-row-controls">
        <div class="qty-box">
          <button type="button" data-action="qty" data-id="${album.id}" data-delta="-1" aria-label="${escapeHtml(album.title)} 수량 감소">−</button>
          <span>${item.qty}</span>
          <button type="button" data-action="qty" data-id="${album.id}" data-delta="1" aria-label="${escapeHtml(album.title)} 수량 증가">+</button>
        </div>
        <button type="button" class="remove-btn" data-action="remove" data-id="${album.id}">삭제</button>
      </div>
    </div>`;
  }).join("");
  const remain = Math.max(0, FREE_SHIPPING - summary.subtotal);
  openModal("CART / 장바구니", "장바구니", `
    <h3 class="modal-title-lg">장바구니 <span style="color:var(--orange)">(${summary.count})</span></h3>
    <p class="modal-sub">동일 음반은 수량이 합산됩니다.</p>
    <div class="cart-list">${rows}</div>
    <div class="cart-summary">
      <div class="summary-line"><span>소계</span><span>₩${money(summary.subtotal)}</span></div>
      <div class="summary-line"><span>배송비</span><span>${summary.shipping === 0 ? "무료" : "₩" + money(summary.shipping)}</span></div>
      <div class="summary-line total"><span>총액</span><strong>₩${money(summary.total)}</strong></div>
      <p class="summary-note">${remain > 0 ? `₩${money(remain)} 더 담으면 무료배송입니다.` : "무료배송 혜택이 적용되었습니다."}</p>
      <div class="cart-actions">
        <button type="button" class="btn btn-orange" data-action="checkout">주문하기 →</button>
        <button type="button" class="btn btn-outline" data-action="continue">계속 둘러보기</button>
      </div>
    </div>`);
}

function showCheckout() {
  if (state.cart.length === 0) { showCart(); return; }
  const summary = cartSummary();
  openModal("ORDER / 주문서", "주문 정보 입력", `
    <h3 class="modal-title-lg">주문서</h3>
    <p class="modal-sub">수령인 · 연락처 · 주소를 입력해 주세요. 데모 주문으로 실제 결제는 진행되지 않습니다.</p>
    <form id="checkoutForm" novalidate>
      <div class="form-grid">
        <div class="form-field" data-field="recipient">
          <label for="recipient">수령인 <span class="req">*</span></label>
          <input id="recipient" name="recipient" type="text" placeholder="홍길동" autocomplete="name">
          <span class="field-error" data-error="recipient"></span>
        </div>
        <div class="form-field" data-field="contact">
          <label for="contact">연락처 <span class="req">*</span></label>
          <input id="contact" name="contact" type="tel" placeholder="010-0000-0000" autocomplete="tel">
          <span class="field-error" data-error="contact"></span>
        </div>
        <div class="form-field" data-field="address">
          <label for="address">주소 <span class="req">*</span></label>
          <textarea id="address" name="address" placeholder="서울특별시 성수동 00-0, 000호"></textarea>
          <span class="field-error" data-error="address"></span>
        </div>
      </div>
      <div class="checkout-box">
        <h3>주문 요약 / ${summary.count}장</h3>
        <div class="summary-line"><span>소계</span><span>₩${money(summary.subtotal)}</span></div>
        <div class="summary-line"><span>배송비</span><span>${summary.shipping === 0 ? "무료" : "₩" + money(summary.shipping)}</span></div>
        <div class="summary-line total"><span>총액</span><strong>₩${money(summary.total)}</strong></div>
      </div>
      <button type="submit" class="btn btn-orange btn-block">모의 주문 완료하기</button>
      <p class="notice-text">※ 본 상점은 포트폴리오용 데모입니다. 입력하신 정보는 서버로 전송되거나 저장되지 않으며 실제 결제가 발생하지 않습니다.</p>
    </form>`);
  document.getElementById("recipient").focus();
}

function showOrderDone(name, summary, orderNo) {
  openModal("ORDER COMPLETE / 주문 완료", "주문이 완료되었습니다", `
    <div class="order-done">
      <div class="order-stamp">ORDER CONFIRMED</div>
      <h3>감사합니다, ${escapeHtml(name)}님</h3>
      <p>주문번호 <span class="order-no">${escapeHtml(orderNo)}</span> · ${summary.count}장의 음반이 준비됩니다.</p>
      <p>결제 금액 ₩${money(summary.total)} (배송비 ${summary.shipping === 0 ? "무료" : "₩" + money(summary.shipping)})</p>
      <p>이 화면은 모의 주문 안내이며, 실제 결제나 개인정보 전송은 이루어지지 않았습니다. 장바구니는 초기화되었습니다.</p>
      <button type="button" class="btn btn-dark" data-action="continue">컬렉션으로 돌아가기</button>
    </div>`);
}

function isValidPhone(value) {
  if (!/^[0-9+\-() ]+$/.test(value)) return false;
  const digits = value.replace(/\D/g, "");
  return /^(01[016789]|02|03[1-3]|0[4-6][1-5])\d{7,8}$/.test(digits);
}

function handleCheckoutSubmit(form) {
  const fields = {
    recipient: form.elements.recipient.value.trim(),
    contact: form.elements.contact.value.trim(),
    address: form.elements.address.value.trim()
  };
  const emptyMessages = {
    recipient: "수령인을 입력해 주세요.",
    contact: "연락처를 입력해 주세요.",
    address: "주소를 입력해 주세요."
  };
  let firstInvalid = null;
  for (const key of Object.keys(fields)) {
    const wrapper = form.querySelector(`[data-field="${key}"]`);
    const err = form.querySelector(`[data-error="${key}"]`);
    const invalid = fields[key].length === 0 || (key === "contact" && !isValidPhone(fields.contact));
    const message = fields[key].length === 0
      ? emptyMessages[key]
      : (key === "contact" ? "올바른 전화번호 형식이 아닙니다. 예: 010-1234-5678" : "");
    wrapper.classList.toggle("has-error", invalid);
    err.textContent = invalid ? message : "";
    if (invalid && !firstInvalid) firstInvalid = form.elements[key];
  }
  if (firstInvalid) {
    firstInvalid.focus();
    return;
  }
  const summary = cartSummary();
  const orderNo = "SB-" + String(Date.now()).slice(-6);
  state.cart = [];
  saveCart();
  updateCartCount();
  showOrderDone(fields.recipient, summary, orderNo);
}

el.searchInput.addEventListener("input", () => {
  state.query = el.searchInput.value;
  renderGrid();
});
el.searchInput.addEventListener("keydown", e => {
  if (e.key === "Enter") {
    document.getElementById("collection").scrollIntoView({ behavior: "smooth" });
  }
});
el.clearSearch.addEventListener("click", () => {
  state.query = "";
  el.searchInput.value = "";
  renderGrid();
  el.searchInput.focus();
});
el.cartBtn.addEventListener("click", showCart);
el.heroDetail.addEventListener("click", () => showDetail(FEATURED.id));
el.heroAdd.addEventListener("click", () => addToCart(FEATURED.id));
el.resetBtn.addEventListener("click", resetFilters);
el.emptyReset.addEventListener("click", resetFilters);
el.sortSelect.addEventListener("change", () => {
  state.sort = el.sortSelect.value;
  renderGrid();
});
el.genreList.addEventListener("click", e => {
  const chip = e.target.closest("[data-genre]");
  if (!chip) return;
  state.genre = state.genre === chip.dataset.genre ? "전체" : chip.dataset.genre;
  renderGenres();
  renderGrid();
});
el.albumGrid.addEventListener("click", e => {
  const addBtn = e.target.closest("[data-add]");
  if (addBtn) { addToCart(addBtn.dataset.add); return; }
  const opener = e.target.closest("[data-open]");
  if (opener) showDetail(opener.dataset.open);
});
el.albumGrid.addEventListener("keydown", e => {
  if (e.key !== "Enter" && e.key !== " ") return;
  const opener = e.target.closest("[data-open]");
  if (opener) { e.preventDefault(); showDetail(opener.dataset.open); }
});
el.modalClose.addEventListener("click", closeModal);
el.modalBackdrop.addEventListener("click", e => {
  if (e.target === el.modalBackdrop) closeModal();
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && !el.modalBackdrop.hidden) closeModal();
});
el.modalBody.addEventListener("click", e => {
  const btn = e.target.closest("[data-action]");
  if (!btn) return;
  const action = btn.dataset.action;
  if (action === "add") {
    addToCart(btn.dataset.id);
  } else if (action === "qty") {
    changeQty(btn.dataset.id, Number(btn.dataset.delta));
    showCart();
  } else if (action === "remove") {
    removeFromCart(btn.dataset.id);
    showCart();
  } else if (action === "checkout") {
    showCheckout();
  } else if (action === "continue") {
    closeModal();
  }
});
el.modalBody.addEventListener("submit", e => {
  if (e.target.id === "checkoutForm") {
    e.preventDefault();
    handleCheckoutSubmit(e.target);
  }
});

renderHero();
renderGenres();
renderGrid();
updateCartCount();
