// ===== Drawer menu + smooth scroll + speaker auto rules =====

const body = document.body;
const menuBtn = document.getElementById('menuBtn');
const closeBtn = document.getElementById('closeBtn');
const drawer = document.getElementById('drawer');
const overlay = document.getElementById('overlay');

const focusableSelector = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])'
].join(',');

let lastFocused = null;

function setAria(open){
  menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  drawer.setAttribute('aria-hidden', open ? 'false' : 'true');
  drawer.inert = !open;
  overlay.hidden = !open;
  menuBtn.setAttribute('aria-label', open ? 'メニューを閉じる' : 'メニューを開く');
}

function openMenu(){
  lastFocused = document.activeElement;
  body.classList.add('is-menu-open');
  setAria(true);
  const first = drawer.querySelector(focusableSelector);
  first && first.focus({ preventScroll: true });
}

function closeMenu(){
  body.classList.remove('is-menu-open');
  if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus({ preventScroll: true });
  setAria(false);
}

function toggleMenu(){
  if (body.classList.contains('is-menu-open')) closeMenu();
  else openMenu();
}

menuBtn?.addEventListener('click', toggleMenu);
closeBtn?.addEventListener('click', closeMenu);
overlay?.addEventListener('click', closeMenu);

// ESC + focus trap
document.addEventListener('keydown', (e) => {
  if (!body.classList.contains('is-menu-open')) return;

  if (e.key === 'Escape') {
    e.preventDefault();
    closeMenu();
    return;
  }

  if (e.key === 'Tab') {
    const focusables = Array.from(drawer.querySelectorAll(focusableSelector));
    if (focusables.length === 0) return;

    const first = focusables[0];
    const last = focusables[focusables.length - 1];

    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }
});

function scrollToAnchor(target) {
  if (target.getAttribute('tabindex') === '-1') target.focus({ preventScroll: true });
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  target.scrollIntoView({ behavior: reduceMotion ? 'instant' : 'smooth', block: 'start' });
}

// Smooth scroll + close drawer on drawer links
drawer?.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  e.preventDefault();
  const id = a.getAttribute('href');
  const el = document.getElementById(id.slice(1));
  closeMenu();
  if (!el) return;
  scrollToAnchor(el);
});

// Smooth scroll for normal anchors
document.querySelectorAll('a[href^="#"]').forEach(a => {
  a.addEventListener('click', (e) => {
    if (drawer && drawer.contains(a)) return;
    const id = a.getAttribute('href');
    const el = document.getElementById(id.slice(1));
    if (!el) return;
    e.preventDefault();
    scrollToAnchor(el);
  });
});

// ===== Speaker layout helpers =====
// - data-count が未指定なら子要素数で自動設定
// - スマホで奇数人数(>=3)なら最後の1人を中央寄せ（is-odd-last付与）
function setupSpeakers(){
  const blocks = document.querySelectorAll('.speakers');
  blocks.forEach(block => {
    const speakers = Array.from(block.children).filter(el => el.classList.contains('speaker'));
    const count = speakers.length;

    if (!block.dataset.count || block.dataset.count === "0") {
      block.dataset.count = String(count);
    }

    // odd last on mobile: 3,5,7... のとき最後だけ中央
    // 2人は中央化しない
    if (count >= 3 && (count % 2 === 1)) {
      block.classList.add('is-odd-last');
    } else {
      block.classList.remove('is-odd-last');
    }
  });
}

setupSpeakers();
window.addEventListener('resize', () => {
  // data-countは変わらないが、運用でDOM差し替えが起きても反映できるように
  setupSpeakers();
});

// ===== Fixed header offset =====
(() => {
  const header = document.querySelector('.topbar');
  if (!header) return;

  const apply = () => {
    const h = header.getBoundingClientRect().height;
    document.documentElement.style.setProperty('--header-h', `${h}px`);
  };

  apply();
  window.addEventListener('resize', apply);
})();

// ===== X share button =====
(() => {
  const btn = document.getElementById('xShareBtn');
  if (!btn) return;

  const text = 'ゲンロン友の会総会 2026';
  const url = location.href;

  const shareUrl =
    'https://twitter.com/intent/tweet?' +
    new URLSearchParams({
      text,
      url
    }).toString();

  btn.href = shareUrl;
})();

/* ==========ここからnew=============== */
// =========================================================
// Image Modal (index.html)
// - Open on click (#timetable/#map images)
// - Scroll resets to top on open
// - Close by backdrop / close button / Esc
// =========================================================
(() => {
  const modal = document.getElementById('imgModal');
  const modalImg = document.getElementById('imgModalImg');
  const modalCaption = document.getElementById('imgModalCaption');

  if (!modal || !modalImg) return;

  const scroller = modal.querySelector('.imgmodal__figure');

  function resetScrollTop() {
    if (!scroller) return;
    scroller.scrollTop = 0;
    // iOS対策：描画タイミングでもう一回
    requestAnimationFrame(() => (scroller.scrollTop = 0));
  }

  function openModal(src, alt) {
    document.body.classList.add('is-imgmodal-open');
    modal.setAttribute('aria-hidden', 'false');

    resetScrollTop();

    modalImg.src = src;
    modalImg.alt = alt || '';
    if (modalCaption) modalCaption.textContent = alt || '';

    // 画像読み込み後も先頭に戻す（縦長の時に効く）
    modalImg.onload = () => resetScrollTop();
  }

  function closeModal() {
    document.body.classList.remove('is-imgmodal-open');
    modal.setAttribute('aria-hidden', 'true');

    if (scroller) scroller.scrollTop = 0;

    modalImg.src = '';
    modalImg.alt = '';
    if (modalCaption) modalCaption.textContent = '';
  }

  // クリックで閉じる（背景/×）
  modal.addEventListener('click', (e) => {
    if (e.target.closest('[data-imgmodal-close]')) {
      e.preventDefault();
      closeModal();
    }
  });

  // Escで閉じる
  document.addEventListener('keydown', (e) => {
    if (!document.body.classList.contains('is-imgmodal-open')) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      closeModal();
    }
  });

  // 対象画像クリックで開く（必要に応じてセレクタ追加OK）
  document.addEventListener('click', (e) => {
    const img = e.target.closest('img.js-imgmodal');
    if (!img) return;
    e.preventDefault();
    openModal(img.src, img.alt);
  });
})();

// ===== Previous event photo gallery =====
(() => {
  const photo = document.getElementById('sokai-gallery-photo');
  const gallery = document.getElementById('sokai-gallery-thumbs');
  if (!photo || !gallery) return;

  const buttons = Array.from(gallery.querySelectorAll('button'));

  function selectPhoto(button) {
    const thumbnail = button.querySelector('img');
    photo.src = thumbnail.src;
    photo.alt = thumbnail.alt;
    photo.setAttribute('width', thumbnail.getAttribute('width'));
    photo.setAttribute('height', thumbnail.getAttribute('height'));

    buttons.forEach((option) => {
      option.setAttribute('aria-pressed', String(option === button));
    });
  }

  gallery.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (button) selectPhoto(button);
  });

  gallery.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    const current = buttons.indexOf(document.activeElement);
    if (current === -1) return;

    event.preventDefault();
    const direction = event.key === 'ArrowRight' ? 1 : -1;
    const next = buttons[(current + direction + buttons.length) % buttons.length];
    next.focus();
    selectPhoto(next);
  });

  gallery.hidden = false;
})();

// ===== News list =====
(() => {
  const btn = document.getElementById("newsToggle");
  if (!btn) return;
  const btnText = btn.querySelector(".news__toggle-text");
  const items = document.querySelectorAll("#newsList .news__item");

  const visibleCount = 3;
  let opened = false;

  /* 初期状態 */

  items.forEach((item, i) => {
    if (i >= visibleCount) {
      item.classList.add("hidden");
    }
  });

  /* ニュースが少ない場合はボタン非表示 */

  if (items.length <= visibleCount) {
    btn.style.display = "none";
  }

  /* クリック */

  btn.addEventListener("click", () => {

    opened = !opened;

    items.forEach((item, i) => {
      if (i >= visibleCount) {
        item.classList.toggle("hidden");
      }
    });

    btn.classList.toggle("open");

    if (opened) {
      btnText.textContent = "閉じる";
    } else {
      btnText.textContent = "もっと見る";
      items[0].scrollIntoView({ behavior: "smooth" });
    }

  });
})();
