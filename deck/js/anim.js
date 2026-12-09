// 장 진입 애니메이션: 숫자 올리기, 도넛 그리기, 막대 키우기, 순차 등장
export const DURATION_MS = 1200;
const STAGGER_MS = 150;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const runs = new WeakMap(); // slide -> {frames:Set, timers:Set}
const ease = (t) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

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

function apply(slide, f) {
  slide.querySelectorAll('[data-count]').forEach((el) => { el.textContent = fmt(parseFloat(el.dataset.count) * f, el); });
  slide.querySelectorAll('[data-bar]').forEach((el) => setBar(el, f));
  slide.querySelectorAll('[data-donut]').forEach((el) => setDonut(el, f));
}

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
  const curve = slide.dataset.animEase === 'inout' ? easeInOut : ease;
  const startId = requestAnimationFrame(() => {
    r.frames.delete(startId);
    slide.classList.remove('pre');
    const t0 = performance.now() + delay;
    const tick = (now) => {
      const t = Math.max(0, Math.min(1, (now - t0) / duration));
      apply(slide, curve(t));
      if (t < 1) { const id = requestAnimationFrame(tick); r.frames.add(id); }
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
  const set = (v) => { p = Math.max(0, Math.min(100, Math.round(v * 10) / 10)); root.style.setProperty('--pos', p + '%'); };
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
  set(50);
  return { set, get };
}

export function installCompare(root = document) {
  root.querySelectorAll('[data-compare]').forEach((el) => { el.__compare = initCompare(el); });
  root.querySelectorAll('.s-fix .tab').forEach((tab) => tab.addEventListener('click', () => {
    const k = tab.dataset.tab, slide = tab.closest('.slide');
    slide.querySelectorAll('.tab').forEach((t) => t.classList.toggle('on', t === tab));
    slide.querySelectorAll('.pane').forEach((p) => p.classList.toggle('on', p.dataset.pane === k));
  }));
}
