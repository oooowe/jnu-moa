import { install as installAnim, installCompare } from './anim.js';
import { installDemo } from './demo.js';
// 제대모아 발표 덱 엔진: 1920×1080 무대 비율 유지, 넘기기, #번호, 전체화면, 시연 모드
const W = 1920, H = 1080;

class Deck {
  constructor(root) {
    this.stage = root;
    this.slides = [...root.querySelectorAll('.slide')];
    this.current = 0;
    this.interactive = false;
    this.ready = false;
  }

  init() {
    this.fit();
    const refit = () => this.fit();
    addEventListener('resize', refit);
    addEventListener('orientationchange', refit);
    addEventListener('load', refit);
    window.visualViewport?.addEventListener('resize', refit);
    if (window.ResizeObserver) new ResizeObserver(refit).observe(document.documentElement);
    addEventListener('keydown', (e) => this.onKey(e));
    addEventListener('hashchange', () => this.goTo(this.fromHash(), { fromHash: true }));
    this.stage.addEventListener('click', (e) => this.onClick(e));
    this.goTo(this.fromHash(), { fromHash: true });
    this.ready = true;
  }

  fit() {
    // innerWidth는 휴대폰 브라우저가 화면을 축소하면 커지므로 실제 화면 크기인 clientWidth를 먼저 쓴다
    const vw = document.documentElement.clientWidth || innerWidth;
    const vh = document.documentElement.clientHeight || innerHeight;
    // 카카오톡 같은 안드로이드 인앱 브라우저는 처음에 화면 크기를 0으로 알려 줄 때가 있다
    // 그대로 맞추면 무대가 0배가 되어 하얀 화면만 남으므로, 크기가 잡힐 때까지 다시 잰다
    if (!vw || !vh) {
      if (!this.refitId) this.refitId = requestAnimationFrame(() => { this.refitId = 0; this.fit(); });
      return;
    }
    const s = Math.min(vw / W, vh / H);
    const x = (vw - W * s) / 2, y = (vh - H * s) / 2;
    this.scale = s;
    this.stage.style.transform = `translate(${x}px, ${y}px) scale(${s})`;
  }

  fromHash() {
    const n = parseInt(location.hash.slice(1), 10);
    return Number.isFinite(n) ? n : 1;
  }

  get count() { return this.slides.length; }

  goTo(n, { fromHash = false } = {}) {
    const next = Math.min(Math.max(1, n), this.count);
    if (next === this.current) return;
    const prevEl = this.slides[this.current - 1];
    if (prevEl) {
      prevEl.classList.remove('is-active');
      document.dispatchEvent(new CustomEvent('slide:leave', { detail: { index: this.current, el: prevEl } }));
    }
    this.current = next;
    const el = this.slides[next - 1];
    el.classList.add('is-active');
    if (this.interactive) this.setInteractive(false);
    if (!fromHash || location.hash !== '#' + next) history.replaceState(null, '', '#' + next);
    document.dispatchEvent(new CustomEvent('slide:enter', { detail: { index: next, el } }));
  }

  next() { this.goTo(this.current + 1); }
  prev() { this.goTo(this.current - 1); }

  setInteractive(on) {
    this.interactive = !!on;
    if (on) document.body.dataset.interactive = 'on';
    else delete document.body.dataset.interactive;
  }

  toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.();
  }

  onKey(e) {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'Escape' && this.interactive) { this.setInteractive(false); return; }
    if (this.interactive) return;
    if (e.target.closest && e.target.closest('input, textarea, [data-own-keys]')) return;
    const k = e.key;
    if (k === 'ArrowRight' || k === 'ArrowDown' || k === ' ' || k === 'PageDown') { e.preventDefault(); this.next(); }
    else if (k === 'ArrowLeft' || k === 'ArrowUp' || k === 'PageUp') { e.preventDefault(); this.prev(); }
    else if (k === 'Home') this.goTo(1);
    else if (k === 'End') this.goTo(this.count);
    else if (k === 'f' || k === 'F') this.toggleFullscreen();
  }

  onClick(e) {
    if (this.interactive) return;
    if (e.target.closest('[data-no-nav], a, button, iframe')) return;
    const r = this.stage.getBoundingClientRect();
    const fx = (e.clientX - r.left) / r.width;
    if (fx < 0.2) this.prev();
    else if (fx > 0.8) this.next();
  }
}

const stage = document.querySelector('.stage');
const deck = new Deck(stage);
window.deck = deck;
installAnim();
installCompare();
installDemo(deck);
deck.init();
export default deck;
