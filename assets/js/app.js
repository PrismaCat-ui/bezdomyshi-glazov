(() => {
  'use strict';

  /* ============================================================
     Константы и утилиты
     ============================================================ */

  const BOARD_PAGE = 12;
  const MONTHS_GEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  const REDUCED_MOTION = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const STATIC_DEMO = window.__DEMO_STATIC__ === true;

  const state = {
    site: null,
    route: null,
    routeSeq: 0,
    timers: new Set(),
    timersSeq: 0
  };

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  // В статической демо-сборке (GitHub Pages) маршруты живут в hash: #/board?type=found
  function routeLocation() {
    if (!STATIC_DEMO) return { pathname: location.pathname, search: location.search, anchor: location.hash };
    const raw = location.hash.replace(/^#/, '');
    const hashIndex = raw.indexOf('#');
    const beforeAnchor = hashIndex >= 0 ? raw.slice(0, hashIndex) : raw;
    const anchor = hashIndex >= 0 ? raw.slice(hashIndex) : '';
    const qIndex = beforeAnchor.indexOf('?');
    return {
      pathname: qIndex >= 0 ? (beforeAnchor.slice(0, qIndex) || '/') : (beforeAnchor || '/'),
      search: qIndex >= 0 ? beforeAnchor.slice(qIndex) : '',
      anchor
    };
  }
  function currentUrlKey() {
    if (STATIC_DEMO) return location.hash.replace(/^#/, '') || '/';
    return location.pathname + location.search + location.hash;
  }
  function setHistoryUrl(url, replace) {
    const target = STATIC_DEMO ? '#' + url : url;
    if (replace) history.replaceState({}, '', target);
    else history.pushState({}, '', target);
  }

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }

  const ICONS = {
    phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
    shield: '<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z"/><path d="m9 12 2 2 4-4"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 1 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    arrowLeft: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    check: '<path d="M5 12l5 5L20 7"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="m14 6 4 4"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
    logout: '<path d="M9 4H5v16h4M14 8l4 4-4 4M18 12H9"/>',
    heart: '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>',
    alert: '<path d="M12 4l9 16H3L12 4z"/><path d="M12 10v4"/><path d="M12 17.3v.2"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 7.4v.2"/>',
    chevronDown: '<path d="m6 9 6 6 6-6"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.5-6 8-6s8 2 8 6"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1"/><path d="M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1"/>',
    home: '<path d="M4 11l8-7 8 7v9h-5v-6h-6v6H4v-9z"/>',
    sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z"/>',
    message: '<path d="M4 5h16v11H9l-5 4V5z"/>',
    send: '<path d="M21 4 3 11l5 2 2 6 3-4 5 4 3-15z"/>',
    share: '<path d="M12 16V4M8 8l4-4 4 4"/><path d="M4 14v6h16v-6"/>',
    paw: '<ellipse cx="7.2" cy="9" rx="2.1" ry="2.8" transform="rotate(-20 7.2 9)" fill="currentColor" stroke="none"/><ellipse cx="11.4" cy="5.8" rx="2.1" ry="2.8" transform="rotate(-6 11.4 5.8)" fill="currentColor" stroke="none"/><ellipse cx="16.2" cy="5.8" rx="2.1" ry="2.8" transform="rotate(8 16.2 5.8)" fill="currentColor" stroke="none"/><ellipse cx="20.2" cy="9.2" rx="2.1" ry="2.8" transform="rotate(22 20.2 9.2)" fill="currentColor" stroke="none"/><path d="M13.9 19.6c-1 0-4.7-2.9-4.7-5.9 0-1.6 1.2-2.8 2.7-2.8.9 0 1.6.4 2 1 .4-.6 1.1-1 2-1 1.5 0 2.7 1.2 2.7 2.8 0 3-3.7 5.9-4.7 5.9z" fill="currentColor" stroke="none"/>'
  };

  function icon(name, size = 20, cls = '') {
    const body = ICONS[name] || '';
    return `<svg class="icon${cls ? ' ' + cls : ''}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
  }

  /* ---------- форматирование ---------- */

  function fmtPhone(e164) {
    const d = String(e164 || '').replace(/\D/g, '');
    if (d.length !== 11) return String(e164 || '');
    return `+7 (${d.slice(1, 4)}) ${d.slice(4, 7)}-${d.slice(7, 9)}-${d.slice(9, 11)}`;
  }

  function maskPhoneInput(raw) {
    let d = String(raw || '').replace(/\D/g, '');
    if (d.startsWith('7') || d.startsWith('8')) d = d.slice(1);
    d = d.slice(0, 10);
    if (d.length <= 3) return d;
    if (d.length <= 6) return `${d.slice(0, 3)} ${d.slice(3)}`;
    if (d.length <= 8) return `${d.slice(0, 3)} ${d.slice(3, 6)}-${d.slice(6)}`;
    return `${d.slice(0, 3)} ${d.slice(3, 6)}-${d.slice(6, 8)}-${d.slice(8)}`;
  }

  function fmtDate(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
    if (!m) return '';
    return `${Number(m[3])} ${MONTHS_GEN[Number(m[2]) - 1] || ''} ${m[1]}`;
  }

  function fmtDateShort(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
    return m ? `${m[3]}.${m[2]}.${m[1]}` : '';
  }

  function fmtDateTime(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const p = (n) => String(n).padStart(2, '0');
    return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()}, ${p(d.getHours())}:${p(d.getMinutes())}`;
  }

  function todayIso() {
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }

  function plural(n, one, few, many) {
    const num = Math.abs(Number(n)) || 0;
    const mod10 = num % 10;
    const mod100 = num % 100;
    if (mod10 === 1 && mod100 !== 11) return one;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
    return many;
  }

  function excerpt(text, max) {
    const s = String(text || '').replace(/\s+/g, ' ').trim();
    return s.length <= max ? s : s.slice(0, max - 1).replace(/[\s.,;:!?-]+$/, '') + '…';
  }

  function options() {
    return state.site.options;
  }
  function typeLabel(id) {
    const t = options().types.find((x) => x.id === id);
    return t ? t.label : '';
  }
  function resolvedLabel(type) {
    return type === 'lost' ? 'Питомец дома' : 'Хозяин нашёлся';
  }

  function setMeta(title, description) {
    document.title = title;
    const desc = $('meta[name="description"]');
    if (desc && description) desc.setAttribute('content', description);
    const ogTitle = $('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute('content', title);
    const ogDesc = $('meta[property="og:description"]');
    if (ogDesc && description) ogDesc.setAttribute('content', description);
  }

  /* ---------- таймеры ---------- */

  function trackInterval(fn, ms) {
    const id = setInterval(fn, ms);
    state.timers.add(id);
    return id;
  }
  function trackTimeout(fn, ms) {
    const id = setTimeout(fn, ms);
    state.timers.add(id);
    return id;
  }
  function clearTrackedTimers() {
    for (const id of state.timers) { clearInterval(id); clearTimeout(id); }
    state.timers.clear();
  }

  /* ---------- API ---------- */

  async function api(path, opts = {}) {
    const { method = 'GET', body } = opts;
    const headers = { Accept: 'application/json' };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    let res;
    try {
      res = await fetch(path, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
    } catch (err) {
      const e = new Error('Нет связи с сервером. Проверьте подключение к интернету и попробуйте ещё раз.');
      e.network = true;
      throw e;
    }
    let data = null;
    try { data = await res.json(); } catch (err) { /* not json */ }
    if (!res.ok) {
      const e = new Error((data && data.error) || 'Не получилось выполнить запрос. Попробуйте ещё раз.');
      e.status = res.status;
      e.field = (data && data.field) || null;
      e.data = data || {};
      throw e;
    }
    return data;
  }

  async function refreshSite() {
    const data = await api('/api/site');
    state.site = data;
    return data;
  }

  /* ============================================================
     Тост, модальные окна, копирование
     ============================================================ */

  function toast(message, type = 'ok') {
    const root = $('#toast-root');
    if (!root) return;
    const el = document.createElement('div');
    el.className = 'toast toast--' + (type === 'error' ? 'error' : 'ok');
    el.setAttribute('role', type === 'error' ? 'alert' : 'status');
    el.innerHTML = `${icon(type === 'error' ? 'alert' : 'check', 18)}<span>${esc(message)}</span>`;
    root.appendChild(el);
    while (root.children.length > 3) root.firstElementChild.remove();
    const remove = () => { el.classList.add('is-leaving'); setTimeout(() => el.remove(), 260); };
    const to = setTimeout(remove, type === 'error' ? 6000 : 4200);
    el.addEventListener('click', () => { clearTimeout(to); remove(); });
  }

  async function copyText(text, okMessage) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        ta.remove();
        if (!ok) throw new Error('copy failed');
      }
      toast(okMessage || 'Скопировано');
    } catch (err) {
      toast('Не удалось скопировать автоматически. Скопируйте вручную: ' + text, 'error');
    }
  }

  let modalState = null;

  function openModal(opts) {
    closeModal();
    const root = $('#modal-root');
    const prevFocus = document.activeElement;
    const wrap = document.createElement('div');
    wrap.className = 'modal ' + (opts.className || '');
    wrap.innerHTML = `<div class="modal__overlay" data-modal-close></div>
      <div class="modal__dialog" role="dialog" aria-modal="true" aria-label="${esc(opts.label || 'Окно')}" tabindex="-1">
        <button class="modal__close" type="button" data-modal-close aria-label="Закрыть">${icon('x', 20)}</button>
        <div class="modal__content">${opts.html || ''}</div>
      </div>`;
    root.appendChild(wrap);
    document.body.classList.add('is-modal-open');
    const dialog = wrap.querySelector('.modal__dialog');
    modalState = { wrap, prevFocus, onClose: opts.onClose || null };
    wrap.addEventListener('click', (e) => {
      if (e.target.closest('[data-modal-close]')) closeModal();
    });
    wrap.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab') return;
      const list = $$('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])', dialog)
        .filter((el) => el.offsetParent !== null);
      if (!list.length) { e.preventDefault(); dialog.focus(); return; }
      const first = list[0];
      const last = list[list.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    requestAnimationFrame(() => {
      const auto = wrap.querySelector('[data-autofocus]') || dialog;
      try { auto.focus({ preventScroll: true }); } catch (err) { /* ignore */ }
    });
    if (opts.onMount) opts.onMount(wrap, dialog);
    return wrap;
  }

  function closeModal() {
    if (!modalState) return;
    const { wrap, prevFocus, onClose } = modalState;
    modalState = null;
    wrap.remove();
    document.body.classList.remove('is-modal-open');
    if (onClose) { try { onClose(); } catch (err) { /* ignore */ } }
    if (prevFocus && prevFocus.isConnected) { try { prevFocus.focus({ preventScroll: true }); } catch (err) { /* ignore */ } }
  }

  function confirmDialog({ title, text, confirmLabel = 'Подтвердить', cancelLabel = 'Отмена', danger = false }) {
    return new Promise((resolve) => {
      let done = false;
      const finish = (value) => {
        if (done) return;
        done = true;
        closeModal();
        resolve(value);
      };
      openModal({
        label: title,
        className: 'modal--confirm',
        html: `<h2 class="modal__title">${esc(title)}</h2>
          <p class="modal__text">${esc(text)}</p>
          <div class="modal__actions">
            <button type="button" class="btn btn--ghost" data-confirm="no">${esc(cancelLabel)}</button>
            <button type="button" class="btn ${danger ? 'btn--danger' : 'btn--primary'}" data-confirm="yes" data-autofocus>${esc(confirmLabel)}</button>
          </div>`,
        onMount(wrap) {
          $$('[data-confirm]', wrap).forEach((btn) => btn.addEventListener('click', () => finish(btn.dataset.confirm === 'yes')));
        },
        onClose() {
          if (!done) { done = true; resolve(false); }
        }
      });
    });
  }

  function openLightbox(src, alt) {
    openModal({
      label: 'Просмотр фотографии',
      className: 'modal--lightbox',
      html: `<figure class="lightbox"><img src="${esc(src)}" alt="${esc(alt || 'Фотография')}"></figure>`
    });
  }

  /* ============================================================
     Шапка, подвал, мобильное меню
     ============================================================ */

  function renderHeader() {
    const header = $('#site-header');
    if (!header || !state.site) return;
    const loc = routeLocation();
    const path = normPath(loc.pathname);
    const params = new URLSearchParams(loc.search);
    const s = state.site.settings;
    const onBoard = path === '/board';
    const isFound = onBoard && params.get('type') === 'found';
    const isLost = onBoard && !isFound;
    const cls = (cond) => (cond ? ' class="is-active" aria-current="page"' : '');
    const menuOpen = header.querySelector('.burger') && header.querySelector('.burger').getAttribute('aria-expanded') === 'true';
    header.innerHTML = `
      <div class="container header__inner">
        <a class="brand" href="/" aria-label="${esc(s.siteName)} — на главную">
          <img class="brand__mark" src="assets/img/logo-mark.webp?v=2" width="44" height="44" alt="">
          <span class="brand__text">
            <span class="brand__name">В Добрые Руки</span>
            <span class="brand__sub">город Глазов</span>
          </span>
        </a>
        <nav class="nav" aria-label="Основная навигация">
          <a href="/board"${cls(isLost)}>Потеряшки</a>
          <a href="/board?type=found"${cls(isFound)}>Найдены</a>
          <a href="/#how">Как это работает</a>
          <a href="/#help">Как помочь</a>
          <a href="/#contacts">Контакты</a>
        </nav>
        <div class="header__actions">
          <a class="btn btn--primary btn--sm header__cta" href="/new" aria-label="Подать объявление">${icon('plus', 16)}<span>Подать объявление</span></a>
          <button class="burger" type="button" data-action="toggle-menu" aria-label="${menuOpen ? 'Закрыть меню' : 'Открыть меню'}" aria-expanded="${menuOpen ? 'true' : 'false'}" aria-controls="mobile-menu">
            <span></span><span></span><span></span>
          </button>
        </div>
      </div>
      <div class="mobile-menu" id="mobile-menu"${menuOpen ? '' : ' hidden'}>
        <nav class="mobile-menu__nav" aria-label="Мобильная навигация">
          <a href="/board">${icon('search', 18)} Потеряшки</a>
          <a href="/board?type=found">${icon('heart', 18)} Найдены</a>
          <a href="/#how">${icon('sparkle', 18)} Как это работает</a>
          <a href="/#help">${icon('paw', 18)} Как помочь</a>
          <a href="/#contacts">${icon('phone', 18)} Контакты</a>
        </nav>
        <div class="mobile-menu__auth">
          <a class="btn btn--primary btn--block" href="/new">${icon('plus', 18)} Подать объявление</a>
        </div>
      </div>`;
  }

  function toggleMobileMenu(force) {
    const header = $('#site-header');
    if (!header) return;
    const menu = $('#mobile-menu', header);
    const burger = $('.burger', header);
    if (!menu || !burger) return;
    const open = typeof force === 'boolean' ? force : menu.hidden;
    menu.hidden = !open;
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    header.classList.toggle('is-menu-open', open);
  }
  function closeMobileMenu() { toggleMobileMenu(false); }

  function renderFooter() {
    const footer = $('#site-footer');
    if (!footer || !state.site) return;
    const s = state.site.settings;
    const year = new Date().getFullYear();
    const phones = s.phones.map((p) => `<a href="tel:${esc(p)}">${esc(fmtPhone(p))}</a>`).join('');
    footer.innerHTML = `
      <div class="footer__top">
        <div class="container footer__grid">
          <div class="footer__brand">
            <a class="brand brand--footer" href="/" aria-label="${esc(s.siteName)} — на главную">
              <img class="brand__mark" src="assets/img/logo-mark.webp?v=2" width="44" height="44" alt="">
              <span class="brand__text"><span class="brand__name">В Добрые Руки</span><span class="brand__sub">город Глазов</span></span>
            </a>
            <p class="footer__about">${esc(s.tagline)}. Доска объявлений о пропавших и найденных питомцах Глазова и помощь сообществу «${esc(s.communityName)}».</p>
            <a class="btn btn--vk" href="${esc(s.vkUrl)}" target="_blank" rel="noopener noreferrer"><span class="vk-glyph" aria-hidden="true">VK</span> Сообщество ВКонтакте</a>
          </div>
          <div class="footer__col">
            <h2 class="footer__title">Потеряшки</h2>
            <ul class="footer__links">
              <li><a href="/board">Все объявления</a></li>
              <li><a href="/board?type=lost">Потерялись</a></li>
              <li><a href="/board?type=found">Найдены</a></li>
              <li><a href="/new">Подать объявление</a></li>
            </ul>
          </div>
          <div class="footer__col">
            <h2 class="footer__title">Помощь</h2>
            <ul class="footer__links">
              <li><a href="/#how">Как это работает</a></li>
              <li><a href="/#tips">Советы по поиску</a></li>
              <li><a href="/#help">Как помочь животным</a></li>
              <li><a href="/#faq">Частые вопросы</a></li>
              <li><a href="/privacy">Политика данных</a></li>
            </ul>
          </div>
          <div class="footer__col">
            <h2 class="footer__title">Связаться</h2>
            <div class="footer__phones">${phones}</div>
            <p class="footer__note">Телефоны сообщества «${esc(s.communityName)}». По вопросам работы сайта и объявлений пишите в сообщество ВКонтакте.</p>
          </div>
        </div>
      </div>
      <div class="footer__bottom">
        <div class="container footer__bottom-inner">
          <p>© ${year} ${esc(s.siteName)}. Общественный проект в помощь сообществу «${esc(s.communityName)}».</p>
          <p>Объявления размещают пользователи. Сайт не является официальным ресурсом органов власти.</p>
        </div>
      </div>`;
  }

  /* ============================================================
     Роутер
     ============================================================ */

  function normPath(pathname) {
    const p = String(pathname || '/').replace(/\/+$/, '');
    return p || '/';
  }

  function parseRoute() {
    const loc = routeLocation();
    const path = normPath(loc.pathname);
    const query = {};
    new URLSearchParams(loc.search).forEach((value, key) => { query[key] = value; });
    if (path === '/') return { name: 'home', path, query };
    if (path === '/board') return { name: 'board', path, query };
    if (path === '/new') return { name: 'new', path, query };
    if (path === '/submitted') return { name: 'submitted', path, query };
    if (path === '/privacy') return { name: 'privacy', path, query };
    const m = /^\/ad\/([a-z0-9-]{4,40})$/.exec(path);
    if (m) return { name: 'ad', id: m[1], path, query };
    return { name: 'notFound', path, query };
  }

  function scrollToHash(hash) {
    const id = decodeURIComponent(String(hash || '').replace(/^#/, ''));
    if (!id) return;
    const el = document.getElementById(id);
    if (!el) return;
    requestAnimationFrame(() => {
      el.scrollIntoView({ behavior: REDUCED_MOTION ? 'auto' : 'smooth', block: 'start' });
    });
  }

  async function navigate(url, opts = {}) {
    const current = currentUrlKey();
    if (url === current) { closeMobileMenu(); return; }
    setHistoryUrl(url, Boolean(opts.replace));
    await renderRoute();
  }

  async function renderRoute(opts = {}) {
    clearTrackedTimers();
    closeModal();
    const seq = ++state.routeSeq;
    const route = parseRoute();
    route.anchor = routeLocation().anchor || '';
    state.route = route;
    renderHeader();
    const main = $('#main');
    const views = {
      home: viewHome, board: viewBoard, ad: viewAd, new: viewNew, submitted: viewSubmitted,
      privacy: viewPrivacy, notFound: viewNotFound
    };
    try {
      await views[route.name](main, route, seq);
    } catch (err) {
      if (seq !== state.routeSeq) return;
      console.error(err);
      main.innerHTML = `<section class="section"><div class="container"><div class="empty-state empty-state--wide">
        <div class="empty-state__icon">${icon('alert', 28)}</div>
        <h1>Не удалось загрузить страницу</h1>
        <p>${esc(err.message || 'Попробуйте обновить страницу.')}</p>
        <div class="empty-state__actions"><button class="btn btn--primary" type="button" data-action="reload">Обновить</button></div>
      </div></div></section>`;
      return;
    }
    if (seq !== state.routeSeq) return;
    closeMobileMenu();
    if (route.anchor) scrollToHash(route.anchor);
    else if (!opts.fromPop) window.scrollTo(0, 0);
    if (opts.focusMain) {
      try { main.focus({ preventScroll: true }); } catch (err) { /* ignore */ }
    }
  }

  /* ============================================================
     Общие компоненты разметки
     ============================================================ */

  function pageHead({ eyebrow = '', title, lead = '', actions = '' }) {
    return `<section class="page-head">
      <div class="container page-head__inner">
        <div class="page-head__text">
          ${eyebrow ? `<p class="eyebrow">${eyebrow}</p>` : ''}
          <h1>${title}</h1>
          ${lead ? `<p class="page-head__lead">${lead}</p>` : ''}
        </div>
        ${actions ? `<div class="page-head__actions">${actions}</div>` : ''}
      </div>
    </section>`;
  }

  function typeBadge(type) {
    return `<span class="badge badge--${type}">${type === 'lost' ? 'Потерялся' : 'Найден'}</span>`;
  }
  function resolvedBadge(type) {
    return `<span class="badge badge--resolved">${icon('check', 13)} ${resolvedLabel(type)}</span>`;
  }
  function photoOf(ad) {
    return ad.photos && ad.photos.length ? ad.photos[0] : 'assets/img/no-photo.svg';
  }

  function adCard(ad, level = 3) {
    const h = level === 2 ? 'h2' : 'h3';
    const photo = photoOf(ad);
    const noPhoto = !(ad.photos && ad.photos.length);
    return `<a class="ad-card ad-card--${ad.type}${ad.status === 'resolved' ? ' is-resolved' : ''}" href="/ad/${esc(ad.id)}" aria-label="${esc(ad.title)} — открыть объявление">
      <span class="ad-card__media" aria-hidden="true">
        <img src="${esc(photo)}" alt="" loading="lazy" decoding="async"${noPhoto ? ' class="ad-card__placeholder"' : ''}>
        <span class="ad-card__badges">${typeBadge(ad.type)}${ad.status === 'resolved' ? resolvedBadge(ad.type) : ''}</span>
      </span>
      <span class="ad-card__body">
        <span class="ad-card__meta"><span>${esc(ad.animal)} · ${esc(ad.district)}</span><span>${esc(fmtDate(ad.dateEvent))}</span></span>
        <${h} class="ad-card__title">${esc(ad.title)}</${h}>
        <span class="ad-card__place">${icon('pin', 15)}<span>${esc(ad.place)}</span></span>
        <span class="ad-card__foot">
          <span class="ad-card__breed">${esc(ad.breed)}</span>
          <span class="ad-card__more">Подробнее ${icon('arrowRight', 15)}</span>
        </span>
      </span>
    </a>`;
  }

  function cardsSkeleton(n = 6) {
    return Array.from({ length: n }, () => `<div class="ad-card ad-card--skeleton" aria-hidden="true">
      <div class="sk sk--media"></div>
      <div class="ad-card__body"><div class="sk sk--line sk--w40"></div><div class="sk sk--line sk--w90"></div><div class="sk sk--line sk--w70"></div><div class="sk sk--line sk--w50"></div></div>
    </div>`).join('');
  }

  /* ============================================================
     Главная
     ============================================================ */

  async function viewHome(main, route, seq) {
    const s = state.site.settings;
    setMeta(`Потерявшиеся животные в Глазове — пропавшие и найденные питомцы — ${s.siteName}`,
      'Потерявшиеся животные Глазова: пропавшие кошки, собаки и другие питомцы, найденные животные и помощь в поиске. Бесплатно разместите объявление о пропаже или находке без регистрации.');
    const data = await api('/api/ads?limit=6');
    if (seq !== state.routeSeq) return;
    const st = state.site.stats;
    const ads = data.ads;
    const help = s.help;
    const vk = esc(s.vkUrl);
    const foodLines = String(help.food || '').split('\n').map((x) => x.trim()).filter(Boolean);
    const phones = s.phones.map((p) => `<a class="phone-link" href="tel:${esc(p)}">${icon('phone', 18)} ${esc(fmtPhone(p))}</a>`).join('');

    main.innerHTML = `
      <section class="hero">
        <div class="hero__decor" aria-hidden="true"></div>
        <div class="container hero__inner">
          <div class="hero__content">
            <p class="hero__badge"><span class="hero__badge-dot"></span> Потерявшиеся животные · сообщество «${esc(s.siteName)}»</p>
            <h1 class="hero__title">Потерялся питомец?<br><span class="hero__title-accent">Его ищет весь Глазов.</span></h1>
            <p class="hero__lead">Разместите объявление о пропаже или находке — бесплатно и без регистрации. Укажите телефон для связи: после проверки администратором объявление увидят те, кто может помочь.</p>
            <div class="hero__actions">
              <a class="btn btn--primary btn--lg" href="/new?type=lost">${icon('paw', 20)} Сообщить о пропаже</a>
              <a class="btn btn--outline btn--lg" href="/new?type=found">Я нашёл животное</a>
            </div>
            <ul class="hero__points">
              <li>${icon('check', 18)} Без регистрации</li>
              <li>${icon('clock', 18)} Публикация после проверки</li>
              <li>${icon('heart', 18)} Бесплатно</li>
            </ul>
            <dl class="hero__stats">
              <div><dt>Актуальных объявлений</dt><dd>${st.activeAds}</dd></div>
              <div><dt>${plural(st.resolvedAds, 'питомец уже дома', 'питомца уже дома', 'питомцев уже дома')}</dt><dd>${st.resolvedAds}</dd></div>
            </dl>
          </div>
          <div class="hero__visual" aria-hidden="true">
            <div class="hero__shape"></div>
            <figure class="hero__photo">
              <img src="assets/img/hero-cat.webp" width="900" height="1125" alt="" fetchpriority="high">
            </figure>
            <div class="hero__float hero__float--top">
              <span class="hero__float-icon">${icon('shield', 22)}</span>
              <span class="hero__float-text"><strong>Проверка администратором</strong><span>перед публикацией на доске</span></span>
            </div>
            <div class="hero__float hero__float--bottom">
              <span class="hero__float-icon hero__float-icon--orange">${icon('heart', 22)}</span>
              <span class="hero__float-text"><strong>${st.resolvedAds} ${plural(st.resolvedAds, 'питомец', 'питомца', 'питомцев')} уже дома</strong><span>спасибо жителям Глазова</span></span>
            </div>
            <img class="hero__paw hero__paw--one" src="assets/img/logo-mark.webp?v=2" alt="" width="72" height="72">
            <img class="hero__paw hero__paw--two" src="assets/img/logo-mark.webp?v=2" alt="" width="48" height="48">
          </div>
        </div>
      </section>

      <section class="section section--ads" id="latest">
        <div class="container">
          <div class="section__head">
            <div>
              <p class="eyebrow">Свежие объявления</p>
              <h2>Потерявшиеся и найденные животные</h2>
              <p class="section__lead">Все пропавшие и найденные животные Глазова: кто-то ищет питомца, кто-то — его хозяина.</p>
            </div>
            <a class="btn btn--ghost section__link" href="/board">Все объявления ${icon('arrowRight', 18)}</a>
          </div>
          ${ads.length
            ? `<div class="ads-grid">${ads.map((ad) => adCard(ad)).join('')}</div>`
            : `<div class="empty-state empty-state--wide">
                <div class="empty-state__icon">${icon('paw', 28)}</div>
                <h3>Пока нет ни одного объявления</h3>
                <p>Если у вас потерялся или нашёлся питомец — станьте первым, кто расскажет об этом городу.</p>
                <div class="empty-state__actions"><a class="btn btn--primary" href="/new">Подать объявление</a></div>
              </div>`}
          <div class="cta-pair">
            <a class="cta-tile cta-tile--lost" href="/new?type=lost">
              <span class="cta-tile__icon">${icon('paw', 24)}</span>
              <span class="cta-tile__text"><strong>Потерялся питомец?</strong><span>Расскажите, где и когда. Чем больше людей увидят — тем быстрее он найдётся.</span></span>
              ${icon('arrowRight', 20)}
            </a>
            <a class="cta-tile cta-tile--found" href="/new?type=found">
              <span class="cta-tile__icon">${icon('heart', 24)}</span>
              <span class="cta-tile__text"><strong>Нашли животное?</strong><span>Опубликуйте объявление — возможно, его уже ищут всей семьёй.</span></span>
              ${icon('arrowRight', 20)}
            </a>
          </div>
        </div>
      </section>

      <section class="section section--how" id="how">
        <div class="container">
          <div class="section__head section__head--center">
            <div>
              <p class="eyebrow">Как это работает</p>
              <h2>Четыре шага — и питомца увидят</h2>
              <p class="section__lead">Ничего сложного: заполните форму, дождитесь проверки и поделитесь объявлением с друзьями.</p>
            </div>
          </div>
          <ol class="steps">
            <li class="step">
              <span class="step__num">01</span>
              <span class="step__icon">${icon('edit', 26)}</span>
              <h3>Заполните объявление</h3>
              <p>Кто потерялся или найден, приметы, место и дата, до четырёх фотографий. Подпишите объявление своим именем и укажите телефон для связи.</p>
            </li>
            <li class="step">
              <span class="step__num">02</span>
              <span class="step__icon">${icon('send', 26)}</span>
              <h3>Отправьте на проверку</h3>
              <p>После отправки объявление попадёт администратору сообщества. Обычно проверка занимает несколько часов — до одобрения объявление на сайте не показывается.</p>
            </li>
            <li class="step">
              <span class="step__num">03</span>
              <span class="step__icon">${icon('share', 26)}</span>
              <h3>Поделитесь с городом</h3>
              <p>После публикации отправьте ссылку в сообщество ВКонтакте, друзьям и в чаты домов — репост реально помогает.</p>
            </li>
            <li class="step">
              <span class="step__num">04</span>
              <span class="step__icon">${icon('check', 26)}</span>
              <h3>Сообщите, когда найдётся</h3>
              <p>Питомец вернулся домой или нашёлся хозяин? Напишите администратору сообщества — он отметит объявление «Питомец дома» или «Хозяин нашёлся».</p>
            </li>
          </ol>
          <div class="how__note">
            ${icon('info', 20)}
            <p><strong>Бесплатно и без посредников.</strong> Мы не берём деньги за размещение объявлений и не просим предоплату за возврат питомца. Если у вас просят деньги за «возврат» — это мошенники, сообщите в сообщество.</p>
          </div>
        </div>
      </section>

      <section class="section section--tips" id="tips">
        <div class="container">
          <div class="section__head">
            <div>
              <p class="eyebrow">Памятка</p>
              <h2>Что делать, если питомец пропал или вы нашли животное</h2>
            </div>
          </div>
          <div class="tips">
            <article class="tip-card tip-card--lost">
              <header class="tip-card__head">
                <span class="tip-card__icon">${icon('paw', 24)}</span>
                <h3>Если пропал ваш питомец</h3>
              </header>
              <ol class="tip-list">
                <li><strong>Обойдите ближайшие дворы.</strong> Кошки чаще прячутся в радиусе 300–500 метров: подвалы, машины, кусты, гаражи. Спрашивайте соседей и консьержей.</li>
                <li><strong>Разместите объявление здесь</strong> и поделитесь им в сообществе ВКонтакте и в чатах домов — чем больше людей знают приметы, тем выше шансы.</li>
                <li><strong>Проверьте «найденышей».</strong> Заглядывайте в раздел «Найдены» и в сообщество: возможно, вашего питомца уже подобрали и ищут хозяев.</li>
                <li><strong>Обзвоните ветклиники и приюты.</strong> Оставьте там описание и фото: раненых животных часто приносят туда.</li>
                <li><strong>Расклейте объявления</strong> у подъездов и на остановках. Для кошки укажите, что она домашняя и пугливая, — так люди охотнее звонят, а не прогоняют.</li>
              </ol>
            </article>
            <article class="tip-card tip-card--found">
              <header class="tip-card__head">
                <span class="tip-card__icon">${icon('heart', 24)}</span>
                <h3>Если вы нашли животное</h3>
              </header>
              <ol class="tip-list">
                <li><strong>Убедитесь, что животному безопасно.</strong> Уведите с дороги, дайте воды. Если питомец ранен или выглядит больным — покажите ветеринару.</li>
                <li><strong>Не отпускайте сразу.</strong> Домашний питомец на улице в стрессе: лучше временно приютить его в безопасном месте или договориться с передержкой.</li>
                <li><strong>Опубликуйте объявление «Найден»</strong> с фото и районом находки — хозяева ищут именно так. Проверьте раздел «Потерялись»: вдруг его уже ищут.</li>
                <li><strong>Будьте осторожны с «хозяевами».</strong> Передавайте животное только после встречи и проверки: попросите фото питомца или особые приметы. Никогда не переводите деньги за возврат.</li>
              </ol>
              <a class="btn btn--primary tip-card__cta" href="/new?type=found">Разместить объявление о находке</a>
            </article>
          </div>
        </div>
      </section>

      <section class="section section--help" id="help">
        <div class="container">
          <div class="help">
            <div class="help__decor" aria-hidden="true"></div>
            <div class="help__content">
              <p class="eyebrow eyebrow--light">Животным нужна помощь</p>
              <h2>Миски не должны остаться пустыми</h2>
              <p class="help__lead">${esc(help.lead)}</p>
              <div class="help__photos" aria-hidden="true">
                <img src="assets/img/found-cat.webp" width="640" height="853" alt="" loading="lazy">
                <img src="assets/img/cat-gray.webp" width="640" height="853" alt="" loading="lazy">
                <img src="assets/img/cat-white.webp" width="640" height="853" alt="" loading="lazy">
              </div>
              <div class="help__food">
                <h3 class="help__subtitle">${icon('heart', 18)} Чем можно помочь</h3>
                <ul class="help__chips">
                  ${foodLines.map((line) => `<li>${esc(line)}</li>`).join('')}
                </ul>
                <p class="help__hint">Корм и вещи можно передать через сообщество, предварительно договорившись о встрече по телефону.</p>
              </div>
              <div class="help__phones">
                <span class="help__phones-label">Договориться о встрече и передать помощь:</span>
                ${phones}
              </div>
            </div>
            <section class="donate-card" aria-label="${help.card ? 'Реквизиты для помощи' : 'Как помочь животным'}">
              <div class="donate-card__head">
                <span class="donate-card__badge">${help.card ? 'Сбербанк' : 'Помощь'}</span>
                <span class="donate-card__icon">${icon('heart', 22)}</span>
              </div>
              ${help.card ? `
              <h3 class="donate-card__title">Перевод на корм и лечение</h3>
              <p class="donate-card__label">Номер карты</p>
              <div class="donate-card__card">
                <span class="donate-card__number" id="help-card">${esc(help.card)}</span>
                <button type="button" class="btn btn--sm btn--dark donate-card__copy" data-copy="${esc(help.card.replace(/\s+/g, ''))}" data-copy-message="Номер карты скопирован">${icon('link', 15)} Копировать</button>
              </div>
              <dl class="donate-card__details">
                <div><dt>Получатель</dt><dd>${esc(help.recipient)}</dd></div>
                ${help.cardPhone ? `<div><dt>Карта привязана к телефону</dt><dd>${esc(fmtPhone(help.cardPhone))}</dd></div>` : ''}
                ${help.note ? `<div><dt>Важно</dt><dd>${esc(help.note)}</dd></div>` : ''}
              </dl>
              <a class="btn btn--vk btn--block" href="${vk}" target="_blank" rel="noopener noreferrer"><span class="vk-glyph" aria-hidden="true">VK</span> Проверить реквизиты в сообществе</a>
              ` : `
              <h3 class="donate-card__title">Помочь животным</h3>
              <p class="donate-card__hint">Реквизиты для перевода, список необходимых вещей и договорённости о передаче корма уточняйте в сообществе ВКонтакте. Там же публикуют отчёты о помощи.</p>
              <a class="btn btn--vk btn--block" href="${vk}" target="_blank" rel="noopener noreferrer"><span class="vk-glyph" aria-hidden="true">VK</span> Написать в сообщество</a>
              `}
            </section>
          </div>
        </div>
      </section>

      <section class="section section--faq" id="faq">
        <div class="container">
          <div class="faq-layout">
            <div class="faq-layout__intro">
              <p class="eyebrow">Вопросы и ответы</p>
              <h2>Частые вопросы</h2>
              <p class="section__lead">Коротко о том, как устроены объявления, проверка и помощь животным.</p>
              <a class="btn btn--outline" href="/new">${icon('plus', 18)} Подать объявление</a>
            </div>
            <div class="faq">
              <details class="faq__item" open>
                <summary>Это правда бесплатно?<span class="faq__chevron">${icon('chevronDown', 18)}</span></summary>
                <div class="faq__body"><p>Да. Размещение объявлений на сайте бесплатное: мы не берём плату за публикацию и не просим переводить деньги за «возврат» питомца. Помощь животным — дело добровольное.</p></div>
              </details>
              <details class="faq__item">
                <summary>Нужна ли регистрация?<span class="faq__chevron">${icon('chevronDown', 18)}</span></summary>
                <div class="faq__body"><p>Нет. Регистрация и вход не нужны: заполните форму, укажите телефон для связи и подпишите объявление. После проверки администратор опубликует его на доске.</p></div>
              </details>
              <details class="faq__item">
                <summary>Кто видит мой номер телефона?<span class="faq__chevron">${icon('chevronDown', 18)}</span></summary>
                <div class="faq__body"><p>Номер виден в вашем объявлении — чтобы с вами могли связаться по поводу питомца. Он не публикуется в других местах и не передаётся третьим лицам. Подробнее — в <a href="/privacy">политике обработки персональных данных</a>.</p></div>
              </details>
              <details class="faq__item">
                <summary>Как быстро появится объявление?<span class="faq__chevron">${icon('chevronDown', 18)}</span></summary>
                <div class="faq__body"><p>После отправки формы объявление попадает администратору сообщества. Обычно проверка занимает несколько часов; до одобрения оно не показывается на сайте. Когда администратор опубликует объявление, оно появится на доске.</p></div>
              </details>
              <details class="faq__item">
                <summary>Питомец нашёлся — что сделать?<span class="faq__chevron">${icon('chevronDown', 18)}</span></summary>
                <div class="faq__body"><p>Напишите администратору сообщества во ВКонтакте или позвоните по телефонам сообщества — он отметит объявление как «Питомец дома» (или «Хозяин нашёлся» для найденного животного). Объявление останется на доске с зелёной отметкой, вдруг кто-то ещё ищет похожего питомца. Если объявление нужно убрать или исправить, администратор поможет.</p></div>
              </details>
              <details class="faq__item">
                <summary>Кто ведёт сайт?<span class="faq__chevron">${icon('chevronDown', 18)}</span></summary>
                <div class="faq__body"><p>Сайт сделан в помощь сообществу «${esc(s.communityName)}» во ВКонтакте. Объявления оставляют жители города, а сообщество помогает с поиском и пристройством животных.</p></div>
              </details>
            </div>
          </div>
        </div>
      </section>

      <section class="section section--contacts" id="contacts">
        <div class="container">
          <div class="contacts">
            <div class="contacts__community">
              <img class="contacts__avatar" src="assets/img/community-avatar.webp?v=2" width="96" height="96" alt="Аватар сообщества «${esc(s.communityName)}»" loading="lazy">
              <div>
                <p class="eyebrow">Мы во ВКонтакте</p>
                <h2>${esc(s.communityName)}</h2>
                <p>«Собаки, щенки, котята, кошки: вера, сострадание, любовь, ответственность, забота, человечность, стерилизация, уход и надежда». Здесь публикуют истории подопечных, объявления о потеряшках и отчёты о помощи.</p>
                <a class="btn btn--vk" href="${vk}" target="_blank" rel="noopener noreferrer"><span class="vk-glyph" aria-hidden="true">VK</span> Открыть сообщество</a>
              </div>
            </div>
            <div class="contacts__phones">
              <h2>Позвонить сообществу</h2>
              <p class="contacts__phones-lead">По вопросам помощи животным, корма и пристройства:</p>
              <div class="contacts__phone-list">${phones}</div>
              <p class="contacts__note">${icon('info', 16)} Если у вас вопрос по работе сайта или объявления, напишите в сообщество ВКонтакте — мы передадим информацию администратору.</p>
            </div>
          </div>
        </div>
      </section>`;
  }

  /* ============================================================
     Доска объявлений
     ============================================================ */

  function boardFiltersFromQuery(query) {
    const opts = options();
    const animalQuery = String(query.animal || '').trim().toLowerCase();
    const animal = (opts.animals || []).find((a) => a.toLowerCase() === animalQuery) || '';
    const district = (opts.districts || []).includes(query.district) ? query.district : '';
    return {
      type: ['lost', 'found'].includes(query.type) ? query.type : '',
      animal,
      district,
      q: typeof query.q === 'string' ? query.q.slice(0, 80) : ''
    };
  }

  function boardQueryString(filters) {
    const params = new URLSearchParams();
    if (filters.type) params.set('type', filters.type);
    if (filters.animal) params.set('animal', filters.animal);
    if (filters.district) params.set('district', filters.district);
    if (filters.q && filters.q.trim()) params.set('q', filters.q.trim());
    return params.toString();
  }

  async function viewBoard(main, route, seq) {
    const s = state.site.settings;
    setMeta(`Потерявшиеся животные Глазова — пропавшие и найденные питомцы — ${s.siteName}`,
      'Потерявшиеся и найденные животные в Глазове: все пропавшие и найденные объявления о кошках, собаках и других животных. Поиск по описанию, животному и району города.');
    const opts = options();
    const filters = boardFiltersFromQuery(route.query);
    const board = { filters, ads: [], total: 0, offset: 0, reqSeq: 0, loading: false };

    main.innerHTML = `
      ${pageHead({
        eyebrow: 'Доска объявлений',
        title: 'Потерявшиеся животные Глазова',
        lead: 'Все пропавшие и найденные животные города: потерявшиеся питомцы и те, кого нашли. Выберите животное или район или посмотрите все объявления.',
        actions: `<a class="btn btn--primary" href="/new">${icon('plus', 18)} Подать объявление</a>`
      })}
      <section class="section section--board">
        <div class="container">
          <div class="toolbar">
            <div class="toolbar__row toolbar__row--top">
              <label class="search-field">
                <span class="sr-only">Поиск по объявлениям</span>
                ${icon('search', 18)}
                <input id="f-q" type="search" placeholder="Кличка, окрас, улица, порода…" maxlength="80" value="${esc(filters.q)}" autocomplete="off">
              </label>
              <div class="toolbar__selects">
                <label class="select-inline">
                  <span class="sr-only">Вид животного</span>
                  <select id="f-animal">
                    <option value="">Все животные</option>
                    ${(opts.animals || []).map((a) => `<option value="${esc(a)}"${filters.animal === a ? ' selected' : ''}>${esc(a)}</option>`).join('')}
                  </select>
                </label>
                <label class="select-inline">
                  <span class="sr-only">Район города</span>
                  <select id="f-district">
                    <option value="">Все районы</option>
                    ${opts.districts.map((d) => `<option value="${esc(d)}"${filters.district === d ? ' selected' : ''}>${esc(d)}</option>`).join('')}
                  </select>
                </label>
              </div>
            </div>
            <div class="toolbar__row toolbar__row--bottom">
              <div class="chips" role="group" aria-label="Тип объявления">
                ${[['', 'Все'], ['lost', 'Потерялись'], ['found', 'Найдены']].map(([v, l]) => `<button type="button" class="chip${filters.type === v ? ' is-active' : ''}" data-filter="type" data-value="${v}" aria-pressed="${filters.type === v}">${l}</button>`).join('')}
              </div>
              <button type="button" class="link-btn toolbar__reset" id="board-reset" hidden>Сбросить фильтры</button>
            </div>
          </div>
          <div class="board__meta">
            <p class="board__count" id="board-count" role="status" aria-live="polite">Загружаем объявления…</p>
          </div>
          <div id="board-results" class="ads-grid" aria-busy="true">${cardsSkeleton(6)}</div>
          <div class="board__more"><button class="btn btn--ghost" id="board-more" type="button" hidden>Показать ещё</button></div>
        </div>
      </section>`;

    const results = $('#board-results', main);
    const countEl = $('#board-count', main);
    const moreBtn = $('#board-more', main);
    const resetBtn = $('#board-reset', main);
    const searchInput = $('#f-q', main);
    const animalSel = $('#f-animal', main);
    const districtSel = $('#f-district', main);

    function hasActiveFilters() {
      return filters.type !== '' || filters.animal !== '' || filters.district !== '' || filters.q.trim() !== '';
    }

    function syncToolbar() {
      $$('[data-filter]', main).forEach((btn) => {
        const active = filters[btn.dataset.filter] === btn.dataset.value;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      animalSel.value = filters.animal;
      districtSel.value = filters.district;
      if (searchInput.value !== filters.q) searchInput.value = filters.q;
      resetBtn.hidden = !hasActiveFilters();
    }

    function syncUrl() {
      const qs = boardQueryString(filters);
      setHistoryUrl('/board' + (qs ? '?' + qs : ''), true);
    }

    function emptyState() {
      const has = hasActiveFilters();
      return `<div class="empty-state empty-state--wide">
        <div class="empty-state__icon">${icon(has ? 'search' : 'paw', 28)}</div>
        <h2>${has ? 'Ничего не нашлось' : 'Пока нет объявлений'}</h2>
        <p>${has ? 'Попробуйте изменить фильтры или сбросить их — возможно, нужное объявление уже есть на доске.' : 'Если у вас потерялся или нашёлся питомец, расскажите об этом городу.'}</p>
        <div class="empty-state__actions">
          ${has ? `<button class="btn btn--ghost" type="button" data-board-reset>Сбросить фильтры</button>` : ''}
          <a class="btn btn--primary" href="/new">Подать объявление</a>
        </div>
      </div>`;
    }

    async function loadBoard(append) {
      const reqSeq = ++board.reqSeq;
      if (!append) {
        board.offset = 0;
        results.setAttribute('aria-busy', 'true');
        results.innerHTML = cardsSkeleton(6);
        moreBtn.hidden = true;
      } else {
        moreBtn.disabled = true;
        moreBtn.textContent = 'Загружаем…';
      }
      const params = new URLSearchParams(boardQueryString(filters));
      params.set('limit', String(BOARD_PAGE));
      params.set('offset', String(append ? board.offset : 0));
      try {
        const data = await api('/api/ads?' + params.toString());
        if (reqSeq !== board.reqSeq) return;
        board.total = data.total;
        if (append) board.ads = board.ads.concat(data.ads);
        else board.ads = data.ads;
        board.offset = board.ads.length;
        results.setAttribute('aria-busy', 'false');
        if (!board.ads.length) {
          results.innerHTML = emptyState();
          countEl.textContent = hasActiveFilters() ? 'По выбранным фильтрам объявлений нет' : 'Объявлений пока нет';
        } else {
          results.innerHTML = board.ads.map((ad) => adCard(ad, 2)).join('');
          const word = plural(board.total, 'объявление', 'объявления', 'объявлений');
          countEl.textContent = hasActiveFilters()
            ? `Найдено ${board.total} ${word}`
            : `${board.total} ${word} на доске`;
        }
        moreBtn.disabled = false;
        moreBtn.textContent = 'Показать ещё';
        moreBtn.hidden = board.offset >= board.total;
      } catch (err) {
        if (reqSeq !== board.reqSeq) return;
        results.setAttribute('aria-busy', 'false');
        results.innerHTML = `<div class="empty-state empty-state--wide">
          <div class="empty-state__icon">${icon('alert', 28)}</div>
          <h2>Не получилось загрузить объявления</h2>
          <p>${esc(err.message)}</p>
          <div class="empty-state__actions"><button class="btn btn--primary" type="button" data-board-retry>Попробовать снова</button></div>
        </div>`;
        countEl.textContent = '';
        moreBtn.hidden = true;
      }
    }

    function applyFilters() {
      syncToolbar();
      syncUrl();
      loadBoard(false);
    }

    function resetFilters() {
      filters.type = '';
      filters.animal = '';
      filters.district = '';
      filters.q = '';
      applyFilters();
    }

    const filterHandler = (e) => {
      const btn = e.target.closest('[data-filter]');
      if (!btn) return;
      const key = btn.dataset.filter;
      if (filters[key] === btn.dataset.value) return;
      filters[key] = btn.dataset.value;
      applyFilters();
    };
    main.querySelector('.toolbar').addEventListener('click', filterHandler);

    animalSel.addEventListener('change', () => { filters.animal = animalSel.value; applyFilters(); });
    districtSel.addEventListener('change', () => { filters.district = districtSel.value; applyFilters(); });

    let searchTimer = null;
    searchInput.addEventListener('input', () => {
      clearTimeout(searchTimer);
      searchTimer = trackTimeout(() => {
        const value = searchInput.value.slice(0, 80);
        if (value.trim() === filters.q.trim()) return;
        filters.q = value;
        syncToolbar();
        syncUrl();
        loadBoard(false);
      }, 320);
    });
    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        clearTimeout(searchTimer);
        filters.q = searchInput.value.slice(0, 80);
        applyFilters();
      }
    });

    resetBtn.addEventListener('click', resetFilters);
    moreBtn.addEventListener('click', () => loadBoard(true));

    results.addEventListener('click', (e) => {
      if (e.target.closest('[data-board-reset]')) resetFilters();
      if (e.target.closest('[data-board-retry]')) loadBoard(false);
    });

    syncToolbar();
    await loadBoard(false);
  }

  /* ============================================================
     Объявление (детальная страница)
     ============================================================ */

  function renderAdHtml(ad, related) {
    const shareUrl = STATIC_DEMO ? location.origin + location.pathname + '#/ad/' + ad.id : location.origin + '/ad/' + ad.id;
    const shareText = `${ad.title} — ${state.site.settings.siteName}`;
    const hasPhotos = ad.photos && ad.photos.length > 0;

    const statusPill = ad.status === 'resolved'
      ? `<span class="pill pill--green">${icon('check', 15)} ${resolvedLabel(ad.type)}</span>`
      : `<span class="pill pill--orange">${icon('search', 15)} ${ad.type === 'lost' ? 'Ищем питомца' : 'Ищем хозяина'}</span>`;

    const gallery = hasPhotos
      ? `<div class="gallery" id="ad-gallery">
          <button class="gallery__main" type="button" data-lightbox="${esc(ad.photos[0])}" aria-label="Открыть фотографию на весь экран">
            <img id="gallery-main-img" src="${esc(ad.photos[0])}" alt="${esc(ad.title)} — фотография 1" decoding="async">
            <span class="gallery__zoom">${icon('search', 16)} Увеличить</span>
          </button>
          ${ad.photos.length > 1 ? `<div class="gallery__thumbs">${ad.photos.map((p, i) => `<button type="button" class="gallery__thumb${i === 0 ? ' is-active' : ''}" data-photo="${esc(p)}" aria-label="Показать фото ${i + 1}"><img src="${esc(p)}" alt="" loading="lazy"></button>`).join('')}</div>` : ''}
        </div>`
      : `<div class="gallery gallery--empty">
          <img src="assets/img/no-photo.svg" alt="Фотография не добавлена" width="800" height="600">
          <p class="gallery__empty-text">${icon('camera', 18)} Фотографий пока нет — но описание поможет узнать питомца</p>
        </div>`;

    const share = `<div class="side-card side-card--share">
        <h2 class="side-card__title">${icon('share', 18)} Помогите найти — поделитесь</h2>
        <p class="side-card__text">Чем больше людей увидят объявление, тем больше шансов вернуть питомца домой.</p>
        <div class="share-grid">
          <a class="share-btn share-btn--vk" href="https://vk.com/share.php?url=${encodeURIComponent(shareUrl)}&title=${encodeURIComponent(shareText)}" target="_blank" rel="noopener noreferrer"><span class="vk-glyph" aria-hidden="true">VK</span> ВКонтакте</a>
          <a class="share-btn share-btn--tg" href="https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}" target="_blank" rel="noopener noreferrer">${icon('send', 17)} Telegram</a>
          <a class="share-btn share-btn--wa" href="https://wa.me/?text=${encodeURIComponent(shareText + ' ' + shareUrl)}" target="_blank" rel="noopener noreferrer">${icon('message', 17)} WhatsApp</a>
          <button class="share-btn share-btn--copy" type="button" data-copy="${esc(shareUrl)}" data-copy-message="Ссылка на объявление скопирована">${icon('link', 17)} Копировать ссылку</button>
        </div>
      </div>`;

    const facts = [
      ['animal', 'Животное', ad.animal],
      ['breed', 'Порода и окрас', ad.breed],
      ['name', 'Кличка', ad.petName],
      ['date', 'Дата события', fmtDate(ad.dateEvent)],
      ['district', 'Район', ad.district],
      ['place', 'Место', ad.place],
      ['author', 'Автор', ad.contactName || 'Автор объявления']
    ].filter((row) => row[2]);

    const relatedHtml = related && related.length ? `<section class="section section--related">
        <div class="container">
          <div class="section__head">
            <div><p class="eyebrow">Смотрите также</p><h2>Другие объявления</h2></div>
            <a class="btn btn--ghost section__link" href="/board">Все объявления ${icon('arrowRight', 18)}</a>
          </div>
          <div class="ads-grid">${related.map((ad) => adCard(ad)).join('')}</div>
        </div>
      </section>` : '';

    return `
      <section class="ad-page">
        <div class="container">
          <nav class="breadcrumbs" aria-label="Навигационная цепочка">
            <a href="/">Главная</a><span aria-hidden="true">/</span>
            <a href="/board">Потеряшки</a><span aria-hidden="true">/</span>
            <span aria-current="page">${esc(excerpt(ad.title, 46))}</span>
          </nav>
          <div class="ad-layout">
            <div class="ad-main">
              ${gallery}
              <div class="ad-head">
                <div class="ad-head__badges">${typeBadge(ad.type)}<span class="badge badge--animal">${esc(ad.animal)}</span>${statusPill}</div>
                <h1 class="ad-head__title">${esc(ad.title)}</h1>
                <ul class="ad-head__meta">
                  <li>${icon('calendar', 16)} ${esc(fmtDate(ad.dateEvent))}</li>
                  <li>${icon('pin', 16)} ${esc(ad.district)}, ${esc(ad.place)}</li>
                </ul>
              </div>
              <div class="ad-block">
                <h2 class="ad-block__title">Описание</h2>
                <div class="ad-description">${esc(ad.description)}</div>
              </div>
              <div class="ad-block">
                <h2 class="ad-block__title">Коротко о питомце</h2>
                <dl class="facts">
                  ${facts.map(([key, label, value]) => `<div class="facts__row"><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join('')}
                  <div class="facts__row"><dt>Телефон для связи</dt><dd><span class="verified">${icon('phone', 16)} ${esc(fmtPhone(ad.phone))}</span></dd></div>
                </dl>
              </div>
              <p class="ad-published">Опубликовано ${esc(fmtDateTime(ad.publishedAt || ad.createdAt))}${ad.status === 'resolved' && ad.resolvedAt ? ` · ${esc(resolvedLabel(ad.type))} ${esc(fmtDateTime(ad.resolvedAt))}` : ''}</p>
              <div class="ad-safety">${icon('alert', 20)}<p><strong>Будьте осторожны.</strong> Никогда не переводите деньги за возврат питомца и не сообщайте лишние личные данные. Договаривайтесь о встрече в людном месте и проверяйте приметы.</p></div>
            </div>
            <div class="ad-side">
              <div class="side-card side-card--contact">
                <div class="side-card__author">
                  <span class="avatar-circle" aria-hidden="true">${esc((ad.contactName || 'А').trim().charAt(0).toUpperCase() || 'А')}</span>
                  <div>
                    <span class="side-card__label">${ad.type === 'lost' ? 'Хозяин питомца' : 'Человек, нашедший животное'}</span>
                    <strong class="side-card__name">${esc(ad.contactName || 'Автор объявления')}</strong>
                  </div>
                </div>
                <a class="btn btn--primary btn--lg btn--block call-btn" href="tel:${esc(ad.phone)}">${icon('phone', 20)} ${esc(fmtPhone(ad.phone))}</a>
                <p class="side-card__hint">Скажите, что звоните по объявлению с сайта «${esc(state.site.settings.siteName)}»${ad.type === 'found' ? '. Если это ваш питомец, возьмите с собой документы или фото — так безопаснее для всех.' : '.'}</p>
                <button type="button" class="link-btn link-btn--danger" id="ad-report">${icon('alert', 15)} Пожаловаться на объявление</button>
              </div>
              ${share}
            </div>
          </div>
        </div>
      </section>
      ${relatedHtml}`;
  }

  async function viewAd(main, route, seq) {
    main.innerHTML = `<section class="section"><div class="container"><div class="ad-loading" role="status" aria-live="polite"><div class="sk sk--gallery"></div><div class="sk sk--line sk--w60"></div><div class="sk sk--line sk--w90"></div><div class="sk sk--line sk--w80"></div><p class="sr-only">Загружаем объявление…</p></div></div></section>`;
    let data;
    try {
      data = await api('/api/ads/' + encodeURIComponent(route.id));
    } catch (err) {
      if (seq !== state.routeSeq) return;
      if (err.status === 404 || err.status === 400) { viewNotFound(main, route, seq, 'Объявление не найдено или снято с публикации'); return; }
      throw err;
    }
    if (seq !== state.routeSeq) return;
    const ad = data.ad;
    setMeta(`${ad.title} — ${state.site.settings.siteName}`, excerpt(ad.description, 180));
    let related = [];
    try {
      const rel = await api('/api/ads?status=active&limit=4');
      related = rel.ads.filter((x) => x.id !== ad.id).slice(0, 3);
    } catch (err) { /* не критично */ }
    if (seq !== state.routeSeq) return;

    main.innerHTML = renderAdHtml(ad, related);

    const gallery = $('#ad-gallery', main);
    if (gallery) {
      const mainBtn = $('.gallery__main', gallery);
      const mainImg = $('#gallery-main-img', gallery);
      const fitFrame = () => {
        if (!mainImg.naturalWidth || !mainImg.naturalHeight) return;
        const ratio = mainImg.naturalWidth / mainImg.naturalHeight;
        mainBtn.style.aspectRatio = String(Math.min(1.9, Math.max(0.8, ratio)));
      };
      mainImg.addEventListener('load', fitFrame);
      if (mainImg.complete && mainImg.naturalWidth) fitFrame();
      gallery.addEventListener('click', (e) => {
        const thumb = e.target.closest('[data-photo]');
        if (thumb) {
          const photo = thumb.dataset.photo;
          mainImg.src = photo;
          mainBtn.dataset.lightbox = photo;
          $$('.gallery__thumb', gallery).forEach((t) => t.classList.toggle('is-active', t === thumb));
          return;
        }
        if (e.target.closest('.gallery__main')) openLightbox(mainBtn.dataset.lightbox, ad.title);
      });
    }

    const reportBtn = $('#ad-report', main);
    if (reportBtn) reportBtn.addEventListener('click', () => openReportModal(ad.id));
  }

  function openReportModal(adId) {
    const reasons = options().reportReasons;
    openModal({
      label: 'Жалоба на объявление',
      className: 'modal--report',
      html: `<h2 class="modal__title">Пожаловаться на объявление</h2>
        <p class="modal__text">Расскажите, что с ним не так. Модератор сообщества проверит объявление и при необходимости скроет его.</p>
        <form id="report-form" novalidate>
          <fieldset class="field choice-group" data-field="reason">
            <legend class="field__label">Причина жалобы</legend>
            <div class="radio-list">
              ${reasons.map((r, i) => `<label class="radio-row"><input type="radio" name="reason" value="${esc(r.id)}"${i === 0 ? ' checked' : ''}><span>${esc(r.label)}</span></label>`).join('')}
            </div>
            <p class="field__error" id="report-error" role="alert"></p>
          </fieldset>
          <div class="modal__actions">
            <button type="button" class="btn btn--ghost" data-modal-close>Отмена</button>
            <button type="submit" class="btn btn--primary">Отправить жалобу</button>
          </div>
        </form>`,
      onMount(wrap) {
        const form = $('#report-form', wrap);
        const errEl = $('#report-error', wrap);
        const submit = form.querySelector('button[type="submit"]');
        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          if (submit.disabled) return;
          const checked = form.querySelector('input[name="reason"]:checked');
          errEl.textContent = '';
          setBusy(submit, true, 'Отправляем…');
          try {
            await api('/api/ads/' + encodeURIComponent(adId) + '/report', { method: 'POST', body: { reason: checked ? checked.value : '' } });
            closeModal();
            toast('Спасибо! Жалоба отправлена — модератор проверит объявление.');
          } catch (err) {
            setBusy(submit, false);
            errEl.textContent = err.message;
          }
        });
      }
    });
  }

  /* ============================================================
     Кнопки-состояния, утилиты форм
     ============================================================ */

  function setBusy(btn, busy, text) {
    if (!btn) return;
    if (busy) {
      if (!btn.dataset.originalHtml) btn.dataset.originalHtml = btn.innerHTML;
      btn.disabled = true;
      btn.setAttribute('aria-busy', 'true');
      btn.innerHTML = `<span class="spinner" aria-hidden="true"></span><span>${esc(text || 'Подождите…')}</span>`;
    } else {
      btn.disabled = false;
      btn.removeAttribute('aria-busy');
      if (btn.dataset.originalHtml) { btn.innerHTML = btn.dataset.originalHtml; delete btn.dataset.originalHtml; }
    }
  }

  function fieldError(input, errEl, message) {
    if (errEl) errEl.textContent = message || '';
    if (input) {
      if (message) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
      const field = input.closest('.field');
      if (field) field.classList.toggle('has-error', Boolean(message));
    }
  }

  function scrollToEl(el) {
    if (!el) return;
    const rect = el.getBoundingClientRect();
    window.scrollTo({ top: Math.max(0, window.scrollY + rect.top - 110), behavior: REDUCED_MOTION ? 'auto' : 'smooth' });
  }

  /* ============================================================
     Форма объявления
     ============================================================ */

  /* ============================================================
     Форма объявления (создание и редактирование)
     ============================================================ */

  const FORM_COPY = {
    lost: {
      titlePh: 'Например: Пропал рыжий кот Барсик на ул. Кирова',
      placeLabel: 'Где потерялся питомец',
      placePh: 'Улица, дом, ориентир — например: ул. Кирова, 12, у магазина «Пятёрочка»',
      dateLabel: 'Когда пропал питомец',
      descLabel: 'Как всё произошло и что важно знать',
      descPh: 'Когда и как пропал, приметы, характер, ошейник, как реагирует на кличку. Чем подробнее — тем больше шансов узнать питомца.'
    },
    found: {
      titlePh: 'Например: Найден котёнок у «Магнита» на Карла Маркса',
      placeLabel: 'Где вы нашли животное',
      placePh: 'Улица, дом, ориентир — например: ул. Карла Маркса, у входа в «Магнит»',
      dateLabel: 'Когда нашли животное',
      descLabel: 'Опишите животное и обстоятельства находки',
      descPh: 'Где и когда нашли, как выглядит, есть ли ошейник, как реагирует на людей, нужна ли помощь ветеринара. Укажите, как с вами связаться.'
    }
  };

  function fileToCompressedDataUrl(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        try {
          const MAX = 1280;
          const w = img.naturalWidth;
          const h = img.naturalHeight;
          if (!w || !h) throw new Error('empty');
          const scale = Math.min(1, MAX / Math.max(w, h));
          const cw = Math.max(1, Math.round(w * scale));
          const ch = Math.max(1, Math.round(h * scale));
          const canvas = document.createElement('canvas');
          canvas.width = cw;
          canvas.height = ch;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, cw, ch);
          ctx.drawImage(img, 0, 0, cw, ch);
          let out = canvas.toDataURL('image/webp', 0.82);
          if (!out.startsWith('data:image/webp')) out = canvas.toDataURL('image/jpeg', 0.84);
          if (out.length > 1900000) out = canvas.toDataURL('image/webp', 0.62);
          if (out.length > 1900000) out = canvas.toDataURL('image/jpeg', 0.66);
          URL.revokeObjectURL(url);
          if (out.length > 1900000) { reject(new Error('too-big')); return; }
          resolve(out);
        } catch (err) {
          URL.revokeObjectURL(url);
          reject(err);
        }
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('decode')); };
      img.src = url;
    });
  }

  function mountAdForm(container, cfg) {
    const opts = options();
    const limits = opts.limits;
    let type = cfg.initialType === 'found' ? 'found' : 'lost';
    let photos = [];
    let processing = 0;
    let submitting = false;
    const submitLabel = 'Отправить на проверку';

    container.innerHTML = `
      <form class="ad-form" id="ad-form" novalidate>
        <div class="ad-form__grid">
          <div class="ad-form__main">
            <div class="form-alert" id="form-alert" role="alert" hidden></div>

            <section class="form-card">
              <h2 class="form-card__title"><span class="form-card__num">1</span> Что произошло</h2>
              <fieldset class="field choice-group" data-field="type">
                <legend class="field__label">Тип объявления</legend>
                <div class="type-choice">
                  <label class="type-option type-option--lost">
                    <input type="radio" name="type" value="lost"${type === 'lost' ? ' checked' : ''}>
                    <span class="type-option__icon">${icon('paw', 24)}</span>
                    <span class="type-option__text"><strong>Потерялся питомец</strong><span>Ищу своего кота, кошку, собаку или другое животное</span></span>
                  </label>
                  <label class="type-option type-option--found">
                    <input type="radio" name="type" value="found"${type === 'found' ? ' checked' : ''}>
                    <span class="type-option__icon">${icon('heart', 24)}</span>
                    <span class="type-option__text"><strong>Я нашёл животное</strong><span>Подобрал питомца и ищу его хозяев</span></span>
                  </label>
                </div>
                <p class="field__error" id="err-type" role="alert"></p>
              </fieldset>
              <div class="field" data-field="animal">
                <label class="field__label" for="f-animal">Животное</label>
                <input class="input" id="f-animal" name="animal" type="text" maxlength="${limits.animalMax}" list="animal-options" autocomplete="off" placeholder="Например: Кошка" aria-describedby="hint-animal err-animal">
                <datalist id="animal-options">
                  ${(opts.animals || []).map((a) => `<option value="${esc(a)}"></option>`).join('')}
                </datalist>
                <p class="field__hint" id="hint-animal">Напишите сами, кто это: кошка, собака, попугай, хорёк…</p>
                <p class="field__error" id="err-animal" role="alert"></p>
              </div>
            </section>

            <section class="form-card">
              <h2 class="form-card__title"><span class="form-card__num">2</span> Где и когда</h2>
              <div class="field" data-field="place">
                <label class="field__label" for="f-place" id="lbl-place">Где потерялся питомец</label>
                <input class="input" id="f-place" name="place" type="text" maxlength="${limits.placeMax}" placeholder="${esc(FORM_COPY[type].placePh)}" value="" aria-describedby="err-place hint-place">
                <p class="field__hint" id="hint-place">Укажите улицу, дом и ориентир — так объявление быстрее заметят.</p>
                <p class="field__error" id="err-place" role="alert"></p>
              </div>
              <div class="form-row">
                <div class="field" data-field="dateEvent">
                  <label class="field__label" for="f-dateEvent" id="lbl-date">Когда пропал питомец</label>
                  <input class="input" id="f-dateEvent" name="dateEvent" type="date" min="${esc(limits.minDate)}" max="${esc(todayIso())}" value="${todayIso()}" aria-describedby="err-dateEvent">
                  <p class="field__error" id="err-dateEvent" role="alert"></p>
                </div>
                <div class="field" data-field="district">
                  <label class="field__label" for="f-district">Район города</label>
                  <select class="input" id="f-district" name="district" required aria-describedby="hint-district err-district">
                    <option value="">Выберите район</option>
                    ${(opts.districts || []).map((d) => `<option value="${esc(d)}">${esc(d)}</option>`).join('')}
                  </select>
                  <p class="field__hint" id="hint-district">Выберите район, где потерялось или найдено животное. Список районов настраивает администратор.</p>
                  <p class="field__error" id="err-district" role="alert"></p>
                </div>
              </div>
            </section>

            <section class="form-card">
              <h2 class="form-card__title"><span class="form-card__num">3</span> Описание</h2>
              <div class="field" data-field="title">
                <div class="field__label-row"><label class="field__label" for="f-title">Заголовок объявления</label><span class="counter" data-counter-for="f-title">0 / ${limits.titleMax}</span></div>
                <input class="input" id="f-title" name="title" type="text" maxlength="${limits.titleMax}" placeholder="${esc(FORM_COPY[type].titlePh)}" value="" aria-describedby="err-title hint-title">
                <p class="field__hint" id="hint-title">Коротко и понятно: кто потерялся или найден и где. Так объявление заметят в ленте.</p>
                <p class="field__error" id="err-title" role="alert"></p>
              </div>
              <div class="form-row">
                <div class="field" data-field="petName">
                  <div class="field__label-row"><label class="field__label" for="f-petName">Кличка <span class="field__optional">если известна</span></label><span class="counter" data-counter-for="f-petName">0 / ${limits.petNameMax}</span></div>
                  <input class="input" id="f-petName" name="petName" type="text" maxlength="${limits.petNameMax}" placeholder="Например: Барсик" value="" aria-describedby="err-petName">
                  <p class="field__error" id="err-petName" role="alert"></p>
                </div>
                <div class="field" data-field="breed">
                  <div class="field__label-row"><label class="field__label" for="f-breed">Порода и окрас</label><span class="counter" data-counter-for="f-breed">0 / ${limits.breedMax}</span></div>
                  <input class="input" id="f-breed" name="breed" type="text" maxlength="${limits.breedMax}" placeholder="Например: рыжий пушистый, зелёные глаза" value="" aria-describedby="err-breed">
                  <p class="field__error" id="err-breed" role="alert"></p>
                </div>
              </div>
              <div class="field" data-field="description">
                <div class="field__label-row"><label class="field__label" for="f-description" id="lbl-desc">Как всё произошло и что важно знать</label><span class="counter" data-counter-for="f-description">0 / ${limits.descriptionMax}</span></div>
                <textarea class="input textarea" id="f-description" name="description" rows="6" maxlength="${limits.descriptionMax}" placeholder="${esc(FORM_COPY[type].descPh)}" aria-describedby="err-description"></textarea>
                <p class="field__error" id="err-description" role="alert"></p>
              </div>
            </section>

            <section class="form-card">
              <h2 class="form-card__title"><span class="form-card__num">4</span> Фотографии <span class="form-card__optional">до ${limits.maxPhotos} штук</span></h2>
              <div class="field" data-field="photos">
                <label class="upload" id="photo-zone" for="photo-input" tabindex="0" aria-label="Добавить фотографии" aria-describedby="photo-hint err-photos">
                  <span class="upload__icon">${icon('camera', 26)}</span>
                  <span class="upload__title">Добавьте фото питомца</span>
                  <span class="upload__sub" id="photo-hint">Нажмите, чтобы выбрать фото из галереи, или перетащите файлы. JPG, PNG или WebP — до ${limits.maxPhotos} фото. Первое фото станет главным.</span>
                </label>
                <input type="file" id="photo-input" class="sr-only" aria-label="Выбрать фотографии из галереи" accept="image/*" multiple>
                <p class="upload__status" id="photo-status" role="status"></p>
                <div class="photo-previews" id="photo-previews"></div>
                <p class="field__error" id="err-photos" role="alert"></p>
              </div>
            </section>

            <section class="form-card">
              <h2 class="form-card__title"><span class="form-card__num">5</span> Подпись и контакты</h2>
              <div class="form-row">
                <div class="field" data-field="contactName">
                  <div class="field__label-row"><label class="field__label" for="f-contactName">Подпись автора <span class="field__optional">имя в объявлении</span></label><span class="counter" data-counter-for="f-contactName">0 / ${limits.contactNameMax}</span></div>
                  <input class="input" id="f-contactName" name="contactName" type="text" maxlength="${limits.contactNameMax}" placeholder="Например: Ольга" value="" aria-describedby="hint-contactName err-contactName">
                  <p class="field__hint" id="hint-contactName">Это имя увидят на странице объявления рядом с телефоном.</p>
                  <p class="field__error" id="err-contactName" role="alert"></p>
                </div>
                <div class="field" data-field="phone">
                  <label class="field__label" for="f-phone">Телефон для связи</label>
                  <div class="phone-input">
                    <span class="phone-input__prefix" aria-hidden="true">+7</span>
                    <input id="f-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="912 123-45-67" maxlength="16" aria-describedby="hint-phone err-phone">
                  </div>
                  <p class="field__hint" id="hint-phone">Будет виден в объявлении — по нему с вами свяжутся.</p>
                  <p class="field__error" id="err-phone" role="alert"></p>
                </div>
              </div>
              <div class="field field--check" data-field="consent">
                <label class="check">
                  <input type="checkbox" id="f-consent" name="consent">
                  <span>Соглашаюсь на обработку персональных данных в соответствии с <a href="/privacy" target="_blank" rel="noopener">политикой</a></span>
                </label>
                <p class="field__error" id="err-consent" role="alert"></p>
              </div>
            </section>

            <div class="ad-form__submit">
              <button class="btn btn--primary btn--lg" type="submit" id="ad-submit">${icon('check', 19)} ${esc(submitLabel)}</button>
              <a class="btn btn--ghost" href="/board">Отмена</a>
              <p class="ad-form__legal">Нажимая кнопку, вы подтверждаете, что информация достоверна, и даёте согласие на обработку данных согласно <a href="/privacy" target="_blank" rel="noopener">политике</a>.</p>
            </div>
          </div>

          <div class="ad-form__aside">
            <div class="aside-card aside-card--tips">
              <h2>${icon('sparkle', 20)} Чтобы объявление заметили</h2>
              <ul>
                <li><strong>Пишите конкретно.</strong> «Рыжий кот с белым пятном на груди» ищется лучше, чем «пропал котик».</li>
                <li><strong>Добавьте несколько фото.</strong> Можно прикрепить до ${limits.maxPhotos} фотографий — объявления с фото смотрят чаще. Снимайте при дневном свете.</li>
                <li><strong>Укажите ориентир.</strong> Магазин, остановка, школа — то, что знают все соседи.</li>
                <li><strong>Поделитесь объявлением.</strong> После публикации отправьте ссылку в сообщество ВКонтакте и в чаты домов.</li>
              </ul>
            </div>
            <div class="aside-card aside-card--status">
              <h2>${icon('shield', 20)} Что будет после отправки</h2>
              <p>Объявление попадёт на проверку администратору сообщества. Обычно это занимает несколько часов — до одобрения оно не показывается на сайте.</p>
              <p>Когда всё будет проверено, администратор опубликует объявление на доске. Если понадобится что-то исправить или убрать объявление, напишите администратору в сообществе ВКонтакте. Когда питомец вернётся домой, администратор отметит объявление «Питомец дома» (или «Хозяин нашёлся» для найденного животного).</p>
            </div>
          </div>
        </div>
      </form>`;

    const form = $('#ad-form', container);
    const alertEl = $('#form-alert', form);
    const submitBtn = $('#ad-submit', form);
    const photoZone = $('#photo-zone', form);
    const photoInput = $('#photo-input', form);
    const photoPreviews = $('#photo-previews', form);
    const photoStatus = $('#photo-status', form);

    function showAlert(message) {
      alertEl.textContent = message;
      alertEl.hidden = false;
    }
    function clearAlert() {
      alertEl.hidden = true;
      alertEl.textContent = '';
    }

    function updateCounter(id) {
      const input = form.querySelector('#' + id);
      const counter = form.querySelector(`[data-counter-for="${id}"]`);
      if (!input || !counter) return;
      counter.textContent = `${input.value.length} / ${input.maxLength}`;
    }
    function updateAllCounters() {
      $$('[data-counter-for]', form).forEach((c) => updateCounter(c.dataset.counterFor));
    }

    function updateDynamicCopy() {
      const copy = FORM_COPY[type];
      const dateLabel = $('#lbl-date', form);
      const placeLabel = $('#lbl-place', form);
      const descLabel = $('#lbl-desc', form);
      const placeInput = $('#f-place', form);
      const titleInput = $('#f-title', form);
      const descInput = $('#f-description', form);
      const dateInput = $('#f-dateEvent', form);
      if (dateLabel) dateLabel.textContent = copy.dateLabel;
      if (placeLabel) placeLabel.textContent = copy.placeLabel;
      if (descLabel) descLabel.textContent = copy.descLabel;
      if (placeInput) placeInput.placeholder = copy.placePh;
      if (titleInput) titleInput.placeholder = copy.titlePh;
      if (descInput) descInput.placeholder = copy.descPh;
      if (dateInput) dateInput.max = todayIso();
    }

    function fieldErrorsClear(field) {
      const node = form.querySelector('#err-' + field);
      if (node) node.textContent = '';
      const group = form.querySelector(`[data-field="${field}"]`);
      if (group) group.classList.remove('has-error');
      $$(`[name="${field}"]`, form).forEach((el) => el.removeAttribute('aria-invalid'));
    }
    function fieldErrorsSet(field, message) {
      const node = form.querySelector('#err-' + field);
      if (node) node.textContent = message;
      const group = form.querySelector(`[data-field="${field}"]`);
      if (group) group.classList.add('has-error');
      $$(`[name="${field}"]`, form).forEach((el) => el.setAttribute('aria-invalid', 'true'));
    }
    function clearAllErrors() {
      $$('.field__error', form).forEach((el) => { el.textContent = ''; });
      $$('.has-error', form).forEach((el) => el.classList.remove('has-error'));
      $$('[aria-invalid]', form).forEach((el) => el.removeAttribute('aria-invalid'));
      clearAlert();
    }

    function focusField(field) {
      const el = form.querySelector(`[name="${field}"]`) || form.querySelector(`[data-field="${field}"]`);
      if (!el) return;
      scrollToEl(el.closest('.field') || el);
      try { el.focus({ preventScroll: true }); } catch (err) { /* ignore */ }
    }

    function validate(values) {
      const errors = {};
      if (!['lost', 'found'].includes(values.type)) errors.type = 'Выберите, что произошло: питомец потерялся или вы его нашли';
      if (values.animal.length < limits.animalMin) errors.animal = 'Укажите, кто потерялся или найден — например, кошка или собака';
      else if (values.animal.length > limits.animalMax) errors.animal = `Животное — не длиннее ${limits.animalMax} символов`;
      if (values.title.length < limits.titleMin) errors.title = `Заголовок слишком короткий — минимум ${limits.titleMin} символа`;
      else if (values.title.length > limits.titleMax) errors.title = `Заголовок — не длиннее ${limits.titleMax} символов`;
      if (values.petName.length > limits.petNameMax) errors.petName = `Кличка — не длиннее ${limits.petNameMax} символов`;
      if (values.breed.length < limits.breedMin) errors.breed = 'Опишите породу и окрас — хотя бы пару слов';
      else if (values.breed.length > limits.breedMax) errors.breed = `Порода и окрас — не длиннее ${limits.breedMax} символов`;
      if (values.description.length < limits.descriptionMin) errors.description = 'Расскажите о питомце подробнее — минимум 10 символов';
      else if (values.description.length > limits.descriptionMax) errors.description = `Описание — не длиннее ${limits.descriptionMax} символов`;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(values.dateEvent)) errors.dateEvent = 'Укажите дату события';
      else if (values.dateEvent > todayIso()) errors.dateEvent = 'Дата события не может быть в будущем';
      else if (values.dateEvent < limits.minDate) errors.dateEvent = 'Дата события слишком давняя';
      if (!values.district) errors.district = 'Выберите район города из списка';
      else if (!(opts.districts || []).includes(values.district)) errors.district = 'Выберите район из списка';
      if (values.place.length < limits.placeMin) errors.place = 'Укажите место: улицу, ориентир или ближайшие дома';
      else if (values.place.length > limits.placeMax) errors.place = `Место — не длиннее ${limits.placeMax} символов`;
      if (values.contactName.length > limits.contactNameMax) errors.contactName = `Имя — не длиннее ${limits.contactNameMax} символов`;
      const phoneDigits = values.phone.replace(/\D/g, '');
      if (phoneDigits.length !== 10 || phoneDigits[0] !== '9') errors.phone = 'Укажите российский мобильный телефон: 9XX XXX-XX-XX';
      if (!values.consent) errors.consent = 'Нужно согласие на обработку персональных данных';
      if (!photos.length && !processing) { /* фото необязательны */ }
      return errors;
    }

    function collectValues() {
      const val = (name) => {
        const el = form.querySelector(`[name="${name}"]`);
        return el ? String(el.value || '').trim() : '';
      };
      const checked = (name) => {
        const el = form.querySelector(`input[name="${name}"]:checked`);
        return el ? el.value : '';
      };
      return {
        type: checked('type'),
        animal: val('animal'),
        title: val('title'),
        petName: val('petName'),
        breed: val('breed'),
        description: val('description').replace(/\r\n?/g, '\n').trim(),
        dateEvent: val('dateEvent'),
        district: val('district'),
        place: val('place'),
        contactName: val('contactName'),
        phone: val('phone'),
        consent: Boolean((form.querySelector('#f-consent') || {}).checked)
      };
    }

    /* --- фото --- */
    function renderPhotos() {
      photoPreviews.innerHTML = photos.map((p, i) => {
        const src = p.kind === 'url' ? p.url : p.dataUrl;
        return `<div class="photo-preview${i === 0 ? ' is-main' : ''}">
          <img src="${src}" alt="Фото ${i + 1}">
          ${i === 0 ? '<span class="photo-preview__label">Главное</span>' : ''}
          <button type="button" class="photo-preview__remove" data-remove-photo="${i}" aria-label="Удалить фото ${i + 1}">${icon('x', 15)}</button>
        </div>`;
      }).join('');
      const left = limits.maxPhotos - photos.length;
      photoZone.classList.toggle('is-full', left <= 0);
      if (!processing) photoStatus.textContent = photos.length ? `Добавлено ${photos.length} из ${limits.maxPhotos} фото${photos.length === 1 ? '' : ''}` : '';
      photoZone.setAttribute('aria-disabled', left <= 0 ? 'true' : 'false');
    }

    photoPreviews.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-remove-photo]');
      if (!btn) return;
      const idx = Number(btn.dataset.removePhoto);
      if (Number.isInteger(idx) && idx >= 0 && idx < photos.length) {
        photos.splice(idx, 1);
        fieldErrorsClear('photos');
        renderPhotos();
      }
    });

    async function addFiles(fileList) {
      const files = Array.from(fileList || []);
      if (!files.length) return;
      let remaining = limits.maxPhotos - photos.length;
      if (remaining <= 0) { toast(`Можно добавить не больше ${limits.maxPhotos} фотографий. Удалите лишнее фото.`, 'error'); return; }
      if (files.length > remaining) toast(`Можно добавить ещё ${remaining} ${plural(remaining, 'фото', 'фото', 'фото')} — лишние файлы пропущены`);
      const accepted = files.slice(0, remaining);
      fieldErrorsClear('photos');
      for (const file of accepted) {
        if (!file.type || !file.type.startsWith('image/')) { toast(`Файл «${file.name}» не похож на изображение — пропускаем`, 'error'); continue; }
        if (file.size > 15 * 1024 * 1024) { toast(`Файл «${file.name}» больше 15 МБ — выберите фото поменьше`, 'error'); continue; }
        processing += 1;
        photoZone.classList.add('is-busy');
        photoStatus.textContent = 'Обрабатываем фотографии…';
        try {
          const dataUrl = await fileToCompressedDataUrl(file);
          if (photos.length < limits.maxPhotos) photos.push({ kind: 'data', dataUrl });
        } catch (err) {
          const msg = err && err.message === 'too-big' ? 'Фото слишком большое даже после сжатия — выберите другое' : `Не удалось прочитать файл «${file.name}» — попробуйте другое фото`;
          toast(msg, 'error');
        }
        processing -= 1;
        if (!processing) { photoZone.classList.remove('is-busy'); renderPhotos(); }
      }
      renderPhotos();
    }

    photoZone.addEventListener('click', (e) => {
      if (processing) { e.preventDefault(); return; }
      if (photos.length >= limits.maxPhotos) {
        e.preventDefault();
        toast(`Можно добавить не больше ${limits.maxPhotos} фотографий. Удалите лишнее фото, чтобы добавить новое.`, 'error');
      }
    });
    photoZone.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (processing) return;
        if (photos.length >= limits.maxPhotos) { toast(`Можно добавить не больше ${limits.maxPhotos} фотографий. Удалите лишнее фото, чтобы добавить новое.`, 'error'); return; }
        photoInput.click();
      }
    });
    photoInput.addEventListener('change', () => {
      addFiles(photoInput.files);
      photoInput.value = '';
    });
    ['dragenter', 'dragover'].forEach((ev) => photoZone.addEventListener(ev, (e) => { e.preventDefault(); photoZone.classList.add('is-dragover'); }));
    ['dragleave', 'drop'].forEach((ev) => photoZone.addEventListener(ev, (e) => { e.preventDefault(); photoZone.classList.remove('is-dragover'); }));
    photoZone.addEventListener('drop', (e) => {
      if (e.dataTransfer && e.dataTransfer.files) addFiles(e.dataTransfer.files);
    });

    /* --- поля --- */
    form.addEventListener('change', (e) => {
      const target = e.target;
      if (target.name === 'type') {
        type = form.querySelector('input[name="type"]:checked').value;
        fieldErrorsClear('type');
        updateDynamicCopy();
      } else if (target.name) {
        fieldErrorsClear(target.name);
      }
    });
    form.addEventListener('input', (e) => {
      const target = e.target;
      if (!target.name) return;
      if (target.id) updateCounter(target.id);
      if (target.name === 'phone') {
        const atEnd = target.selectionStart === target.value.length;
        target.value = maskPhoneInput(target.value);
        if (atEnd) { try { target.setSelectionRange(target.value.length, target.value.length); } catch (err) { /* ignore */ } }
      }
      fieldErrorsClear(target.name);
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (submitting) return;
      clearAllErrors();
      if (processing > 0) { showAlert('Подождите, фотографии ещё обрабатываются.'); return; }
      const values = collectValues();
      const errors = validate(values);
      const keys = Object.keys(errors);
      if (keys.length) {
        keys.forEach((field) => fieldErrorsSet(field, errors[field]));
        const summary = keys.length === 1 ? errors[keys[0]] : 'Проверьте, пожалуйста, выделенные поля — в них не хватает данных.';
        showAlert(summary);
        focusField(keys[0]);
        return;
      }
      const payload = Object.assign({}, values, { photos: photos.map((p) => (p.kind === 'url' ? p.url : p.dataUrl)) });
      submitting = true;
      setBusy(submitBtn, true, 'Отправляем на проверку…');
      try {
        await api('/api/ads', { method: 'POST', body: payload });
        await refreshSite().catch(() => {});
        toast('Объявление отправлено на проверку администратору');
        navigate('/submitted');
      } catch (err) {
        submitting = false;
        setBusy(submitBtn, false);
        if (err.field) {
          fieldErrorsSet(err.field, err.message);
          showAlert(err.message);
          focusField(err.field);
        } else {
          showAlert(err.message);
          scrollToEl(alertEl);
        }
      }
    });

    updateDynamicCopy();
    updateAllCounters();
    renderPhotos();
  }

  /* ============================================================
     Страницы: новое объявление, редактирование, мои объявления, вход
     ============================================================ */

  async function viewNew(main, route, seq) {
    const s = state.site.settings;
    setMeta(`Подать объявление о пропаже или находке животного — ${s.siteName}`,
      'Бесплатно разместите объявление о потерявшемся или найденном животном в Глазове без регистрации. Напишите, кто потерялся, выберите район и добавьте фото.');
    main.innerHTML = `
      ${pageHead({
        eyebrow: 'Новое объявление',
        title: 'Подать объявление',
        lead: 'Заполните форму и укажите телефон для связи — объявление уйдёт администратору на проверку. Публикация бесплатная, регистрация не нужна.',
        actions: ''
      })}
      <section class="section section--form">
        <div class="container container--form" id="ad-form-root"></div>
      </section>`;
    mountAdForm($('#ad-form-root', main), { initialType: route.query.type === 'found' ? 'found' : 'lost' });
  }

  async function viewSubmitted(main) {
    const s = state.site.settings;
    setMeta(`Объявление отправлено на проверку — ${s.siteName}`, 'Объявление отправлено администратору сообщества и появится на сайте после проверки.');
    main.innerHTML = `
      ${pageHead({
        eyebrow: 'Готово',
        title: 'Объявление отправлено на проверку',
        lead: 'Спасибо! Администратор сообщества проверит объявление и опубликует его на доске. Обычно это занимает несколько часов.',
        actions: ''
      })}
      <section class="section">
        <div class="container">
          <div class="empty-state empty-state--wide">
            <div class="empty-state__icon">${icon('check', 28)}</div>
            <h2>Что дальше?</h2>
            <p>Пока объявление на проверке, оно не показывается на сайте. Когда администратор его одобрит, оно появится на доске объявлений — его увидят жители Глазова. Если нужно что-то исправить или убрать объявление, напишите администратору в сообществе ВКонтакте.</p>
            <div class="empty-state__actions"><a class="btn btn--primary" href="/board">${icon('search', 18)} На доску объявлений</a><a class="btn btn--ghost" href="/">На главную</a><a class="btn btn--ghost" href="/new">Подать ещё одно</a></div>
          </div>
        </div>
      </section>`;
  }

  /* ============================================================
     Политика данных и 404
     ============================================================ */

  async function viewPrivacy(main, route, seq) {
    const s = state.site.settings;
    setMeta(`Политика обработки персональных данных — ${s.siteName}`, `Как сайт «${s.siteName}» обрабатывает и защищает персональные данные пользователей.`);
    const phones = s.phones.map((p) => `<a href="tel:${esc(p)}">${esc(fmtPhone(p))}</a>`).join(', ');
    main.innerHTML = `
      ${pageHead({
        eyebrow: 'Документы',
        title: 'Политика обработки персональных данных',
        lead: 'Коротко и по-человечески: какие данные собирает сайт, зачем они нужны и как их защитить.'
      })}
      <section class="section section--doc">
        <div class="container container--doc">
          <article class="doc">
            <p class="doc__meta">Редакция от 26 декабря 2026 года. Сайт «${esc(s.siteName)}» — общественный проект в помощь сообществу «${esc(s.communityName)}».</p>

            <h2>1. Общие положения</h2>
            <p>Настоящая политика описывает, как сайт «${esc(s.siteName)}» (далее — Сайт) обрабатывает персональные данные посетителей. Отправляя объявление через форму на Сайте, вы соглашаетесь с условиями этой политики. Если вы не согласны — пожалуйста, не отправляйте объявление.</p>

            <h2>2. Какие данные мы собираем</h2>
            <ul>
              <li><strong>Номер телефона</strong> — вы указываете его в форме объявления добровольно, чтобы с вами могли связаться по поводу питомца.</li>
              <li><strong>Данные объявления</strong> — текст, кличка, порода и окрас, район и место события, дата, фотографии, подпись автора (имя для связи).</li>
              <li><strong>Технические данные</strong> — время запросов и IP-адрес обрабатываются в памяти сервера для защиты от спама и злоупотреблений. Журналы с IP-адресами на диск не записываются.</li>
            </ul>

            <h2>3. Зачем мы обрабатываем данные</h2>
            <ul>
              <li>приём объявления, его проверка администратором сообщества и публикация на доске после одобрения;</li>
              <li>отображение контактов для связи по поводу питомца;</li>
              <li>защита Сайта от спама, мошенничества и злоупотреблений (ограничение частоты запросов, модерация).</li>
            </ul>

            <h2>4. Что видят другие пользователи</h2>
            <p>На доске объявлений публикуются: заголовок, описание, фотографии, кличка, порода и окрас, район, место и дата события, указанное вами имя для связи и <strong>номер телефона</strong>. Номер виден всем посетителям страницы объявления — это нужно, чтобы с вами могли связаться. Не указывайте в описании и на фото лишние личные данные (адрес квартиры, документы, номера автомобилей).</p>

            <h2>5. Передача данных третьим лицам</h2>
            <p>Мы не продаём и не передаём данные рекламным сетям и третьим лицам. Данные могут быть предоставлены только по запросу уполномоченных государственных органов в порядке, установленном законом.</p>

            <h2>6. Хранение и защита</h2>
            <p>Данные хранятся на сервере Сайта. Объявления, не прошедшие проверку, не показываются посетителям. Доступ к панели администратора защищён паролем и ограничением попыток входа. Не передавайте пароль от панели управления посторонним.</p>

            <h2>7. Ваши права</h2>
            <ul>
              <li><strong>Исправить или удалить объявление</strong> можно, написав администратору сообщества во ВКонтакте или позвонив по телефонам сообщества.</li>
              <li><strong>Отозвать согласие и запросить удаление номера и объявлений</strong> можно там же — мы удалим объявление и связанные с ним данные.</li>
              <li>Отметку «Питомец дома» / «Хозяин нашёлся» ставит администратор сообщества по вашей просьбе.</li>
            </ul>

            <h2>8. Согласие и изменения</h2>
            <p>Отправляя форму объявления с отмеченным согласием, вы даёте согласие на обработку персональных данных для целей, перечисленных выше. Политика может обновляться: актуальная версия всегда доступна на этой странице.</p>

            <h2>9. Контакты</h2>
            <p>Сообщество «${esc(s.communityName)}», ВКонтакте: <a href="${esc(s.vkUrl)}" target="_blank" rel="noopener noreferrer">${esc(s.vkUrl)}</a>. Телефоны: ${phones}.</p>

            <div class="notice notice--muted">${icon('info', 20)}<div>Это шаблонная политика для общественного сайта-доски объявлений. Перед публикацией в интернете её стоит проверить с администратором сообщества и при необходимости дополнить реквизитами оператора персональных данных.</div></div>
          </article>
        </div>
      </section>`;
  }

  async function viewNotFound(main, route, seq, customTitle) {
    const s = state.site.settings;
    setMeta(`${customTitle || 'Страница не найдена'} — ${s.siteName}`, 'Запрашиваемая страница не найдена.');
    main.innerHTML = `
      <section class="section section--404">
        <div class="container">
          <div class="not-found">
            <div class="not-found__art" aria-hidden="true">
              <span class="not-found__code">404</span>
              <img src="assets/img/logo-mark.webp?v=2" width="96" height="96" alt="">
            </div>
            <h1>${esc(customTitle || 'Такой страницы нет')}</h1>
            <p>${customTitle ? 'Возможно, объявление уже закрыто или удалено администратором. Посмотрите другие объявления на доске — вдруг именно вас там кто-то ищет.' : 'Возможно, ссылка устарела или в адресе опечатка. Давайте вернёмся туда, где всё на месте.'}</p>
            <div class="not-found__actions">
              <a class="btn btn--primary btn--lg" href="/board">${icon('search', 19)} К объявлениям</a>
              <a class="btn btn--outline btn--lg" href="/">На главную</a>
            </div>
          </div>
        </div>
      </section>`;
  }

  /* ============================================================
     Глобальные обработчики и запуск
     ============================================================ */

  document.addEventListener('click', (e) => {
    const target = e.target instanceof Element ? e.target : null;
    if (!target) return;

    const copyEl = target.closest('[data-copy]');
    if (copyEl) {
      copyText(copyEl.dataset.copy, copyEl.dataset.copyMessage || 'Скопировано');
    }

    const actionEl = target.closest('[data-action]');
    if (actionEl) {
      const action = actionEl.dataset.action;
      if (action === 'toggle-menu') toggleMobileMenu();
      else if (action === 'reload') location.reload();
      return;
    }

    const link = target.closest('a[href]');
    if (!link) return;
    if (link.target && link.target !== '_self') return;
    if (link.hasAttribute('download')) return;
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const href = link.getAttribute('href');
    if (!href || !href.startsWith('/') || href.startsWith('//')) return;
    e.preventDefault();
    navigate(href, { focusMain: true });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (modalState) { closeModal(); return; }
      const header = $('#site-header');
      if (header && header.classList.contains('is-menu-open')) { closeMobileMenu(); const burger = $('.burger', header); if (burger) burger.focus(); }
    }
  });

  window.addEventListener('popstate', () => { renderRoute({ fromPop: true }); });

  let scrollTicking = false;
  window.addEventListener('scroll', () => {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(() => {
      const header = $('#site-header');
      if (header) header.classList.toggle('is-scrolled', window.scrollY > 8);
      scrollTicking = false;
    });
  }, { passive: true });

  async function boot() {
    const main = $('#main');
    try {
      state.site = await api('/api/site');
    } catch (err) {
      main.innerHTML = `<section class="section"><div class="container"><div class="empty-state empty-state--wide">
        <div class="empty-state__icon">${icon('alert', 28)}</div>
        <h1>Сайт временно недоступен</h1>
        <p>${esc(err.message || 'Не удалось подключиться к серверу.')}</p>
        <div class="empty-state__actions"><button class="btn btn--primary" type="button" data-action="reload">Обновить</button></div>
      </div></div></section>`;
      return;
    }
    renderFooter();
    renderHeader();
    await renderRoute();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
