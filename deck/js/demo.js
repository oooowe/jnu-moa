// 6번 장 라이브 시연: 지연 로딩, 시연 모드, 오프라인 대체, 가장자리 화살표
const EDGE = 0.06;      // 무대 좌우 6%가 가장자리 감지 영역
const HIDE_MS = 1500;   // 가장자리를 벗어난 뒤 화살표가 숨기까지

export function initDemo(root, opts = {}) {
  const deck = opts.deck || window.deck;
  const slide = root.closest('.slide');
  const frame = root.querySelector('.demo-frame');
  const hint = slide.querySelector('.demo-hint');
  const btnOffline = slide.querySelector('.demo-offline');
  const btnV1 = slide.querySelector('.demo-v1');
  const btnMax = root.querySelector('.demo-max');
  const btnMobile = slide.querySelector('.demo-mobile');
  const edges = { prev: slide.querySelector('.edge-prev'), next: slide.querySelector('.edge-next') };
  const liveSrc = opts.liveSrc ?? root.dataset.live;
  const offlineSrc = opts.offlineSrc ?? root.dataset.offline;
  const v1Src = root.dataset.v1;
  const timeoutMs = () => opts.timeoutMs ?? (Number(root.dataset.timeout) || 8000);
  let src = null, loaded = false, timer = 0, hideTimer = 0;

  const isOn = () => slide.classList.contains('is-active');

  function load(next) {
    src = next; loaded = false;
    clearTimeout(timer);
    hint.hidden = true;
    frame.setAttribute('src', next);
    btnOffline.setAttribute('aria-pressed', String(next === offlineSrc));
    btnOffline.textContent = next === offlineSrc ? '라이브로 돌아가기' : '오프라인 보기';
    btnV1.setAttribute('aria-pressed', String(next === v1Src));
    btnV1.textContent = next === v1Src ? '지금 버전 보기' : '설문 당시 v1';
    if (next !== offlineSrc) timer = setTimeout(() => { if (!loaded && src === next) hint.hidden = false; }, timeoutMs());
  }

  // 전체화면에서 Esc를 브라우저가 먼저 가져가지 않도록 잠근다(Esc를 길게 누르면 전체화면이 풀린다)
  const lockEsc = () => { if (document.fullscreenElement) navigator.keyboard?.lock?.(['Escape'])?.catch?.(() => {}); };
  const unlockEsc = () => { try { navigator.keyboard?.unlock?.(); } catch {} };
  // 전체화면으로 시연 장에 있는 동안은 Esc를 늘 잠가 두고, Esc 순서를 직접 처리한다
  // 크게 보기 해제 → 직접 조작 해제 → 그다음 Esc에 전체화면 해제
  const syncLock = () => { if (isOn() && document.fullscreenElement) lockEsc(); else unlockEsc(); };
  document.addEventListener('fullscreenchange', syncLock);
  function enter() { if (!deck.interactive) deck.setInteractive(true); lockEsc(); }
  // 크게 보기: 서비스가 무대 전체(전체화면이면 화면 전체)를 채우고 바로 조작 상태가 된다
  function setMax(on) {
    root.classList.toggle('max', on);
    btnMax.setAttribute('aria-pressed', String(on));
    btnMax.setAttribute('aria-label', on ? '서비스 화면 원래 크기로' : '서비스 화면 크게 보기');
    if (on) {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().then(lockEsc).catch(() => {});
      enter();
      frame.focus();
    }
  }
  btnMax.addEventListener('click', (e) => { e.stopPropagation(); setMax(!root.classList.contains('max')); });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !isOn()) return;
    e.preventDefault();
    if (deck.interactive || root.classList.contains('max')) exit();
    else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }, true);

  function exit() {
    setMax(false);
    deck.setInteractive(false);
    deck.stage.focus({ preventScroll: true });
  }

  // 같은 origin이면 서비스 문서 안의 클릭, 리모컨 키, 마우스 위치를 직접 받는다
  function hook() {
    let doc;
    try { doc = frame.contentDocument; } catch { return; }
    if (!doc || doc.__demoHooked) return;
    doc.__demoHooked = true;
    doc.addEventListener('pointerdown', enter, true);
    doc.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.preventDefault(); exit(); }
      else if (e.key === 'PageDown') { e.preventDefault(); exit(); deck.next(); }
      else if (e.key === 'PageUp') { e.preventDefault(); exit(); deck.prev(); }
    }, true);
    doc.addEventListener('mousemove', (e) => {
      const r = frame.getBoundingClientRect();
      const k = r.width / frame.offsetWidth;
      edgeAt(r.left + e.clientX * k, r.top + e.clientY * k);
    }, { passive: true });
  }

  frame.addEventListener('load', () => {
    if (!src) return;
    loaded = true; clearTimeout(timer); hint.hidden = true;
    hook();
  });
  // 다른 origin이라 문서에 손댈 수 없을 때: 포커스가 iframe으로 넘어가면 시연 모드
  addEventListener('blur', () => setTimeout(() => { if (isOn() && document.activeElement === frame) enter(); }));
  // 프레임 밖을 누르면 슬라이드로 복귀
  document.addEventListener('pointerdown', (e) => {
    if (deck.interactive && isOn() && !root.contains(e.target) && !e.target.closest('.edge-btn')) exit();
  }, true);

  // 가장자리 화살표
  function show(which, on) { edges[which].classList.toggle('on', on); }
  function edgeAt(clientX, clientY) {
    if (!isOn()) return;
    const r = deck.stage.getBoundingClientRect();
    const fx = (clientX - r.left) / r.width, fy = (clientY - r.top) / r.height;
    // 위아래 10%는 비워 둔다(크게 보기 버튼과 겹치지 않게)
    const side = fy < 0.1 || fy > 0.9 ? null : fx < EDGE ? 'prev' : fx > 1 - EDGE ? 'next' : null;
    if (side) {
      clearTimeout(hideTimer); hideTimer = 0;
      show(side, true); show(side === 'prev' ? 'next' : 'prev', false);
    } else if (!hideTimer && (edges.prev.classList.contains('on') || edges.next.classList.contains('on'))) {
      hideTimer = setTimeout(() => { show('prev', false); show('next', false); hideTimer = 0; }, HIDE_MS);
    }
  }
  addEventListener('mousemove', (e) => edgeAt(e.clientX, e.clientY), { passive: true });
  for (const [which, btn] of Object.entries(edges)) {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      btn.blur();
      if (which === 'next') deck.next(); else deck.prev();
    });
  }

  btnOffline.addEventListener('click', () => load(src === offlineSrc ? liveSrc : offlineSrc));
  // 휴대폰처럼 스크롤 막대를 숨긴다(목록과 내 달력을 오갈 때 막대가 바뀌며 흔들리던 것도 사라진다)
  function phoneStyle() {
    let doc; try { doc = frame.contentDocument; } catch { return; }
    if (!doc || !doc.head) return;
    let s = doc.getElementById('deck-phone');
    if (root.classList.contains('mobile')) {
      if (!s) { s = doc.createElement('style'); s.id = 'deck-phone'; s.textContent = 'html{scrollbar-width:none}html::-webkit-scrollbar,body::-webkit-scrollbar{display:none}'; doc.head.appendChild(s); }
    } else if (s) s.remove();
  }
  frame.addEventListener('load', phoneStyle);
  btnMobile.addEventListener('click', () => {
    const on = !root.classList.contains('mobile');
    root.classList.toggle('mobile', on);
    phoneStyle();
    btnMobile.setAttribute('aria-pressed', String(on));
    btnMobile.textContent = on ? 'PC로 보기' : '모바일로 보기';
  });
  btnV1.addEventListener('click', () => load(src === v1Src ? liveSrc : v1Src));

  // 서비스가 처음 뜨는 데 몇 초 걸리므로 바로 앞 장(5번)에서 미리 불러 둔다
  const myIndex = deck.slides.indexOf(slide) + 1;
  document.addEventListener('slide:enter', (e) => {
    if (!src && (e.detail.index === myIndex || e.detail.index === myIndex - 1)) load(liveSrc);
    if (e.detail.index === myIndex) syncLock();
  });
  document.addEventListener('slide:leave', (e) => {
    if (e.detail.el !== slide) return;
    clearTimeout(hideTimer); hideTimer = 0; show('prev', false); show('next', false);
    setMax(false);
    unlockEsc();
  });

  return {
    mode: () => (src === offlineSrc ? 'offline' : 'live'),
    useOffline: () => load(offlineSrc),
    useLive: () => load(liveSrc),
  };
}

export function installDemo(deck) {
  const root = document.querySelector('.demo');
  if (!root) return null;
  deck.stage.tabIndex = -1;
  window.demo = initDemo(root, { deck });
  return window.demo;
}
