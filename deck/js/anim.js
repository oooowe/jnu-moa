// 장 진입 애니메이션: 숫자 올리기, 도넛 그리기, 막대 키우기, 순차 등장
export const DURATION_MS = 1200;
const STAGGER_MS = 150;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const runs = new WeakMap(); // slide -> {frames:Set, timers:Set}
const ease = (t) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
// 천천히 출발해 가운데서 가장 빠르고 다시 천천히 멈춘다(정점 속도가 낮아 자연스럽다)
const easeSine = (t) => 0.5 - Math.cos(Math.PI * t) / 2;
// easeOutQuart: 확 치고 나갔다가 끝에서 길게 감속하는 대표적인 ease-out 곡선
const easeOutQuart = (t) => 1 - Math.pow(1 - t, 4);
// GSAP expo.inOut: 천천히 출발해 가운데서 확 빨라졌다가 끝에서 길게 감속하는 모션 그래픽 곡선(사용자 선택)
const expoIn = (p) => (p ? Math.pow(2, 10 * (p - 1)) : 0);
const easeExpoInOut = (p) => (p < 0.5 ? expoIn(p * 2) / 2 : 1 - expoIn((1 - p) * 2) / 2);
const EASES = { out: ease, inout: easeInOut, sine: easeSine, outquart: easeOutQuart, expoinout: easeExpoInOut };

function fmt(v, el) {
  const d = parseInt(el.dataset.decimals || '0', 10);
  const s = d ? v.toFixed(d) : Math.round(v).toLocaleString('ko-KR');
  return s + (el.dataset.suffix || '');
}

function setBar(el, f) {
  const max = parseFloat(el.dataset.max || '1');
  const pct = (parseFloat(el.dataset.bar) / max) * 100 * f;
  if (el.dataset.axis === 'x') el.style.width = pct + '%';
  else el.style.height = pct + '%';
}

function setDonut(el, f) {
  const c = 2 * Math.PI * el.r.baseVal.value;
  el.style.strokeDasharray = String(c);
  el.style.strokeDashoffset = String(c * (1 - parseFloat(el.dataset.donut) * f));
}

const ANIMATED = '[data-count],[data-bar],[data-donut]';
function applyOne(el, f) {
  if (el.dataset.count !== undefined) el.textContent = fmt(parseFloat(el.dataset.count) * f, el);
  else if (el.dataset.bar !== undefined) setBar(el, f);
  else setDonut(el, f);
}
function apply(slide, f) { slide.querySelectorAll(ANIMATED).forEach((el) => applyOne(el, f)); }

function cancel(slide) {
  const r = runs.get(slide);
  if (!r) return;
  r.frames.forEach(cancelAnimationFrame);
  r.timers.forEach(clearTimeout);
  runs.delete(slide);
}

export function resetSlide(slide) {
  cancel(slide);
  if (reduced()) { apply(slide, 1); slide.classList.remove('pre'); return; }
  apply(slide, 0);
  slide.classList.add('pre');
}

export function playSlide(slide) {
  cancel(slide);
  if (reduced()) { apply(slide, 1); slide.classList.remove('pre'); return; }
  apply(slide, 0);
  slide.classList.add('pre');
  const r = { frames: new Set(), timers: new Set() };
  runs.set(slide, r);
  // 순차 등장: 다음 프레임에 pre를 떼고 자식마다 지연을 준다
  slide.querySelectorAll('[data-reveal]').forEach((box) => {
    [...box.children].forEach((ch, i) => { ch.style.transitionDelay = (i * STAGGER_MS) + 'ms'; });
  });
  // 장마다 data-anim-delay, data-anim-duration, data-anim-ease="inout"으로 속도를 바꿀 수 있다
  const delay = parseInt(slide.dataset.animDelay || '0', 10);
  const duration = parseInt(slide.dataset.animDuration || String(DURATION_MS), 10);
  const curve = EASES[slide.dataset.animEase] || ease;
  // 요소마다 data-at(시작 시각 ms), data-dur, data-ease로 따로 움직일 수 있다
  const items = [...slide.querySelectorAll(ANIMATED)].map((el) => ({
    el, at: parseInt(el.dataset.at || '0', 10), dur: parseInt(el.dataset.dur || String(duration), 10), curve: EASES[el.dataset.ease] || curve,
  }));
  const startId = requestAnimationFrame(() => {
    r.frames.delete(startId);
    slide.classList.remove('pre');
    const t0 = performance.now() + delay;
    const tick = (now) => {
      let done = true;
      for (const it of items) {
        const t = Math.max(0, Math.min(1, (now - t0 - it.at) / it.dur));
        applyOne(it.el, it.curve(t));
        if (t < 1) done = false;
      }
      if (!done) { const id = requestAnimationFrame(tick); r.frames.add(id); }
    };
    const id = requestAnimationFrame(tick); r.frames.add(id);
  });
  r.frames.add(startId);
}

export function install(root = document) {
  root.querySelectorAll('.slide').forEach((s) => { if (!s.classList.contains('is-active')) resetSlide(s); });
  document.addEventListener('slide:enter', (e) => playSlide(e.detail.el));
  document.addEventListener('slide:leave', (e) => resetSlide(e.detail.el));
}

// 8번 장 전후 비교 슬라이더
export function initCompare(root) {
  let p = 50;
  const set = (v) => {
    p = Math.max(0, Math.min(100, Math.round(v * 10) / 10));
    root.style.setProperty('--pos', p + '%');
    // 끝에 가린 쪽의 이름표는 숨기고, 손잡이는 틀 안쪽으로 붙여 잘리지 않게 한다
    root.classList.toggle('at-right', p >= 99.5);
    root.classList.toggle('at-left', p <= 0.5);
    const w = root.offsetWidth, x = (p / 100) * w, r = 28;
    root.style.setProperty('--knob', (w ? Math.min(Math.max(x, r), w - r) - x : 0) + 'px');
  };
  const get = () => p;
  const fromX = (clientX) => { const r = root.getBoundingClientRect(); return ((clientX - r.left) / r.width) * 100; };
  let dragging = false;
  root.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; dragging = true; root.setPointerCapture?.(e.pointerId); set(fromX(e.clientX)); e.preventDefault(); });
  root.addEventListener('pointermove', (e) => { if (dragging) set(fromX(e.clientX)); });
  const stop = () => { dragging = false; };
  root.addEventListener('pointerup', stop);
  root.addEventListener('pointercancel', stop);
  root.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { set(p + 5); e.preventDefault(); e.stopPropagation(); }
    else if (e.key === 'ArrowLeft') { set(p - 5); e.preventDefault(); e.stopPropagation(); }
  });
  // 마감일 없는 공지: 개선 후 화면의 '펼쳐 보기'를 직접 눌러 본다
  const hit = root.querySelector('.expand-hit');
  if (hit) hit.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = !root.classList.contains('open');
    root.classList.toggle('open', open);
    hit.setAttribute('aria-expanded', String(open));
  });
  set(100); // 처음엔 선이 오른쪽 끝: 설문 당시 화면만 보인다
  return { set, get, reset: () => { set(100); if (hit) { root.classList.remove('open'); hit.setAttribute('aria-expanded', 'false'); } } };
}

export function installCompare(root = document) {
  root.querySelectorAll('[data-compare]').forEach((el) => { el.__compare = initCompare(el); });
  // 8번 장에 다시 들어오면 모든 비교를 오른쪽 끝(설문 당시)에서 다시 시작한다
  document.addEventListener('slide:enter', (e) => {
    e.detail.el.querySelectorAll('[data-compare]').forEach((el) => el.__compare?.reset());
  });
  root.querySelectorAll('.s-fix .tab').forEach((tab) => tab.addEventListener('click', () => {
    const k = tab.dataset.tab, slide = tab.closest('.slide');
    slide.querySelectorAll('.tab').forEach((t) => t.classList.toggle('on', t === tab));
    slide.querySelectorAll('.pane').forEach((p) => p.classList.toggle('on', p.dataset.pane === k));
  }));
}
