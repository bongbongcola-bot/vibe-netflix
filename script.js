const API_KEY = '590b8882ba0a103c0ac93b3a6bd09310';
const BASE_URL = 'https://api.themoviedb.org/3';
const IMG_BASE  = 'https://image.tmdb.org/t/p/';

let allMovies = [];
let filteredMovies = [];
let currentPage = 1;
let totalPages = 1;
let heroMovie = null;
const CARDS_PER_PAGE = 20;

// id → movie 객체 조회용 맵 (onclick 대신 이벤트 위임에 사용)
const movieMap = {};

/* ── FETCH ── */
async function fetchMovies(page = 1) {
  showSkeletons();
  try {
    const res = await fetch(
      `${BASE_URL}/movie/now_playing?api_key=${API_KEY}&language=ko-KR&page=${page}`
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    allMovies = data.results;
    filteredMovies = [...allMovies];
    currentPage = 1;
    updateHero();
    renderPage();
    updatePagination();
  } catch (err) {
    document.getElementById('movies-grid').innerHTML =
      `<p style="color:#e87c7c;grid-column:1/-1;padding:40px 0">영화를 불러오지 못했습니다. (${err.message})</p>`;
  }
}

/* ── HERO ── */
function updateHero() {
  const picks = filteredMovies.filter(m => m.backdrop_path && m.overview);
  if (!picks.length) return;
  const m = picks[Math.floor(Math.random() * Math.min(5, picks.length))];
  setHero(m);
}

function setHero(m) {
  heroMovie = m;

  // 배경 이미지
  document.getElementById('hero-bg').style.backgroundImage =
    m.backdrop_path ? `url(${IMG_BASE}original${m.backdrop_path})` : 'none';

  // 텍스트 콘텐츠 fade 교체
  const content = document.getElementById('hero-content');
  content.classList.remove('hero-fade-in');
  void content.offsetWidth;
  content.classList.add('hero-fade-in');

  document.getElementById('hero-title').textContent = m.title;
  document.getElementById('hero-rating').innerHTML =
    `★ ${m.vote_average.toFixed(1)} <span style="color:#aaa;font-size:.8em">(${m.vote_count.toLocaleString()}명)</span>`;
  document.getElementById('hero-release').textContent =
    m.release_date ? m.release_date.slice(0, 7) : '';
  document.getElementById('hero-lang').textContent = langName(m.original_language);
  document.getElementById('hero-overview').textContent = m.overview || '';

  // 선택 카드 하이라이트
  document.querySelectorAll('.card').forEach(el => {
    el.classList.toggle('card-selected', el.dataset.id === String(m.id));
  });
}

function openHeroModal() {
  if (heroMovie) openModal(heroMovie);
}

/* ── SKELETONS ── */
function showSkeletons() {
  document.getElementById('movies-grid').innerHTML =
    Array.from({length: 20}, () => `<div class="skeleton skel-card"></div>`).join('');
}

/* ── RENDER ── */
function renderPage() {
  const grid   = document.getElementById('movies-grid');
  const noRes  = document.getElementById('no-results');
  const start  = (currentPage - 1) * CARDS_PER_PAGE;
  const slice  = filteredMovies.slice(start, start + CARDS_PER_PAGE);

  if (!slice.length) {
    grid.innerHTML = '';
    noRes.style.display = 'block';
    document.getElementById('pagination').style.display = 'none';
    return;
  }
  noRes.style.display = 'none';
  document.getElementById('pagination').style.display = 'flex';

  // movieMap 갱신 (이벤트 위임에서 id로 객체 조회)
  slice.forEach(m => { movieMap[m.id] = m; });

  grid.innerHTML = slice.map(m => {
    const poster = m.poster_path
      ? `<img class="card-poster" src="${IMG_BASE}w342${m.poster_path}" alt="" loading="lazy"
             onerror="this.style.display='none';this.nextElementSibling.style.display='flex'">`
      : '';
    const placeholder = `<div class="card-poster-placeholder" style="${m.poster_path ? 'display:none' : ''}">🎬</div>`;
    const year = m.release_date ? m.release_date.slice(0, 4) : '—';
    const selected = heroMovie && heroMovie.id === m.id ? ' card-selected' : '';
    return `
      <div class="card${selected}" data-id="${m.id}">
        ${poster}${placeholder}
        <div class="card-info">
          <div class="card-title" title="${m.title}">${m.title}</div>
          <div class="card-meta">
            <span class="card-rating">★ ${m.vote_average.toFixed(1)}</span>
            <span class="card-year">${year}</span>
          </div>
        </div>
      </div>`;
  }).join('');
}

/* ── 카드 클릭 이벤트 위임 ── */
document.getElementById('movies-grid').addEventListener('click', e => {
  const card = e.target.closest('.card[data-id]');
  if (!card) return;
  const movie = movieMap[card.dataset.id];
  if (!movie) return;
  setHero(movie);
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

/* ── PAGINATION ── */
function updatePagination() {
  totalPages = Math.max(1, Math.ceil(filteredMovies.length / CARDS_PER_PAGE));
  document.getElementById('page-info').textContent = `${currentPage} / ${totalPages}`;
  document.getElementById('prev-btn').disabled = currentPage <= 1;
  document.getElementById('next-btn').disabled = currentPage >= totalPages;
}

function changePage(dir) {
  currentPage = Math.max(1, Math.min(totalPages, currentPage + dir));
  renderPage();
  updatePagination();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ── MODAL ── */
function openModal(movie) {
  const m = movie;
  const wrap = document.getElementById('modal-image-wrap');
  wrap.innerHTML = m.backdrop_path
    ? `<img id="modal-backdrop" src="${IMG_BASE}w1280${m.backdrop_path}" alt="${m.title}" />`
    : `<div id="modal-backdrop-placeholder">🎬</div>`;

  document.getElementById('modal-title').textContent = m.title;
  if (m.title !== m.original_title) {
    document.getElementById('modal-title').innerHTML +=
      `<div style="font-size:.9rem;font-weight:400;color:#888;margin-top:4px">${m.original_title}</div>`;
  }

  document.getElementById('modal-meta').innerHTML = `
    <span class="rating-badge">★ ${m.vote_average.toFixed(1)}</span>
    <span style="color:#888">${m.vote_count.toLocaleString()}명 평가</span>
    ${m.release_date ? `<span>📅 ${m.release_date}</span>` : ''}
    <span>🌐 ${langName(m.original_language)}</span>
    ${m.adult ? '<span style="color:#e87c7c">18+</span>' : ''}
  `;

  document.getElementById('modal-overview').textContent =
    m.overview || '줄거리 정보가 없습니다.';

  document.getElementById('modal-genres').innerHTML =
    (m.genre_ids || []).map(id => `<span class="genre-tag">${genreName(id)}</span>`).join('');

  document.getElementById('modal-overlay').classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  document.getElementById('modal-overlay').classList.remove('open');
  document.body.style.overflow = '';
}

function handleOverlayClick(e) {
  if (e.target === document.getElementById('modal-overlay')) closeModal();
}

document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

/* ── SEARCH ── */
let searchTimer;
document.getElementById('search-input').addEventListener('input', e => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    const q = e.target.value.trim().toLowerCase();
    filteredMovies = q
      ? allMovies.filter(m =>
          m.title.toLowerCase().includes(q) ||
          m.original_title.toLowerCase().includes(q) ||
          (m.overview && m.overview.toLowerCase().includes(q))
        )
      : [...allMovies];
    currentPage = 1;
    renderPage();
    updatePagination();
  }, 250);
});

/* ── SCROLL NAV ── */
window.addEventListener('scroll', () => {
  document.getElementById('nav').classList.toggle('scrolled', window.scrollY > 50);
});

/* ── HELPERS ── */
function langName(code) {
  const map = {
    ko: '한국어', en: '영어', ja: '일본어', zh: '중국어', fr: '프랑스어',
    es: '스페인어', de: '독일어', it: '이탈리아어', pt: '포르투갈어', ru: '러시아어',
    hi: '힌디어', ar: '아랍어', th: '태국어', id: '인도네시아어',
  };
  return map[code] || code?.toUpperCase() || '—';
}

const GENRES = {
  28: '액션', 18: '드라마', 35: '코미디', 27: '공포', 878: 'SF', 10749: '로맨스',
  16: '애니메이션', 80: '범죄', 12: '어드벤처', 14: '판타지', 53: '스릴러',
  99: '다큐멘터리', 10752: '전쟁', 37: '서부극', 36: '역사', 10402: '음악',
  9648: '미스터리', 10770: 'TV 영화', 10751: '가족',
};
function genreName(id) { return GENRES[id] || `#${id}`; }

/* ── INIT ── */
fetchMovies();
