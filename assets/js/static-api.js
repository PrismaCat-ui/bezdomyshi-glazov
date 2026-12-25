/* Статическая демо-версия для GitHub Pages: подменяет публичный /api/* локальным хранилищем браузера.
   Панели управления в статической сборке нет — новые объявления ждут проверки администратора. */
(function () {
  'use strict';

  window.__DEMO_STATIC__ = true;
  const M = window.BGModel;
  const STORAGE_KEY = 'bg_static_demo_v1';
  const origFetch = window.fetch.bind(window);

  let state = null;
  let lastSaved = '';
  let loadingPromise = null;

  class ApiError extends Error {
    constructor(status, message, field) {
      super(message);
      this.status = status;
      this.field = field || null;
    }
  }

  const nowIso = () => new Date().toISOString();
  const randomHex = (bytes) => {
    const arr = new Uint8Array(bytes);
    crypto.getRandomValues(arr);
    return Array.from(arr).map((b) => b.toString(16).padStart(2, '0')).join('');
  };

  function jsonResponse(data, status) {
    return new Response(JSON.stringify(data), {
      status: status || 200,
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
    });
  }

  function snapshot() {
    return JSON.stringify({
      settings: state.settings,
      settingsUpdatedAt: state.settingsUpdatedAt,
      ads: state.ads
    });
  }

  function restore(json) {
    const s = JSON.parse(json);
    state = {
      settings: M.normalizeSettings(s.settings, M.defaultSettingsObject()),
      settingsUpdatedAt: typeof s.settingsUpdatedAt === 'string' ? s.settingsUpdatedAt : nowIso(),
      ads: Array.isArray(s.ads) ? s.ads : []
    };
  }

  function persist() {
    const json = snapshot();
    try {
      localStorage.setItem(STORAGE_KEY, json);
    } catch (err) {
      if (lastSaved) restore(lastSaved);
      throw new ApiError(507, 'Хранилище демо-режима в браузере переполнено. Очистите данные сайта в настройках браузера.');
    }
    lastSaved = json;
  }

  async function ensureLoaded() {
    if (state) return;
    if (!loadingPromise) {
      loadingPromise = (async () => {
        let saved = null;
        try {
          const raw = localStorage.getItem(STORAGE_KEY);
          if (raw) saved = JSON.parse(raw);
        } catch (err) { saved = null; }
        if (saved && saved.settings && Array.isArray(saved.ads)) {
          restore(JSON.stringify(saved));
          lastSaved = snapshot();
          return;
        }
        const seedUrl = new URL('data/seed.json', document.baseURI).href;
        const res = await origFetch(seedUrl, { cache: 'no-store' });
        if (!res.ok) throw new Error('Не удалось загрузить демо-данные');
        const seed = await res.json();
        state = {
          settings: M.normalizeSettings(seed.settings, M.defaultSettingsObject()),
          settingsUpdatedAt: seed.generatedAt || nowIso(),
          ads: Array.isArray(seed.ads) ? seed.ads : []
        };
        lastSaved = snapshot();
      })();
    }
    await loadingPromise;
  }

  function publicStats() {
    const visible = state.ads.filter((a) => a.publication === 'published' && a.status !== 'closed');
    return {
      activeAds: visible.filter((a) => a.status === 'active').length,
      resolvedAds: visible.filter((a) => a.status === 'resolved').length,
      totalAds: visible.length
    };
  }

  function publicAnimalOptions() {
    const seen = [];
    for (const ad of state.ads) {
      if (!M.isPubliclyVisible(ad) || !ad.animal) continue;
      if (!seen.some((x) => x.toLowerCase() === ad.animal.toLowerCase())) seen.push(ad.animal);
    }
    return seen.sort((a, b) => a.localeCompare(b, 'ru'));
  }

  function findAd(id) {
    return state.ads.find((a) => a.id === id) || null;
  }

  function newAdId() {
    for (let i = 0; i < 30; i++) {
      const id = randomHex(5);
      if (!findAd(id)) return id;
    }
    return 'a' + randomHex(8);
  }

  function normalizePhotos(input) {
    if (input === undefined) return [];
    if (!Array.isArray(input)) throw new ApiError(400, 'Некорректный список фотографий', 'photos');
    if (input.length > M.AD_LIMITS.maxPhotos) throw new ApiError(400, `Можно добавить не больше ${M.AD_LIMITS.maxPhotos} фотографий`, 'photos');
    const out = [];
    for (const item of input) {
      if (typeof item !== 'string') throw new ApiError(400, 'Некорректный формат фотографии', 'photos');
      if (/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(item)) {
        if (item.length > 2500000) throw new ApiError(400, 'Фото слишком большое — выберите другое', 'photos');
        out.push(item);
      } else if (/^(?:\.\/)?assets\/img\/demo\/[a-z0-9-]{1,60}\.webp$/.test(item)) {
        out.push(item);
      } else {
        throw new ApiError(400, 'Некорректная ссылка на фотографию', 'photos');
      }
    }
    return out;
  }

  function adFieldsFrom(src) {
    const keys = ['type', 'animal', 'title', 'petName', 'breed', 'description', 'dateEvent', 'district', 'place', 'contactName', 'phone'];
    const out = {};
    for (const key of keys) out[key] = src[key];
    return out;
  }

  async function handleApi(rawUrl, init) {
    try {
      await ensureLoaded();
      const url = new URL(rawUrl, location.href);
      const pathname = url.pathname;
      const method = (init && init.method ? String(init.method) : 'GET').toUpperCase();
      let body = {};
      if (init && typeof init.body === 'string' && init.body) {
        try { body = JSON.parse(init.body); } catch (err) { throw new ApiError(400, 'Некорректный JSON'); }
        if (!body || typeof body !== 'object' || Array.isArray(body)) throw new ApiError(400, 'Некорректный формат запроса');
      }

      if (pathname === '/api/health' && method === 'GET') {
        return jsonResponse({ ok: true, service: 'bezdomyshi-glazov' });
      }

      if (pathname === '/api/site' && method === 'GET') {
        const s = state.settings;
        return jsonResponse({
          ok: true,
          settings: s,
          stats: publicStats(),
          options: {
            animals: publicAnimalOptions(),
            types: M.AD_TYPES,
            districts: s.districts,
            reportReasons: M.REPORT_REASONS,
            statuses: M.AD_STATUSES,
            limits: M.AD_LIMITS
          },
          settingsUpdatedAt: state.settingsUpdatedAt
        });
      }

      if (pathname === '/api/ads' && method === 'GET') {
        const filters = {
          status: url.searchParams.get('status') || 'all',
          type: url.searchParams.get('type') || '',
          animal: url.searchParams.get('animal') || '',
          district: url.searchParams.get('district') || '',
          q: String(url.searchParams.get('q') || '').slice(0, 80)
        };
        const all = M.filterPublicAds(state.ads, filters);
        const limitRaw = Number(url.searchParams.get('limit'));
        const offsetRaw = Number(url.searchParams.get('offset'));
        const limit = Number.isFinite(limitRaw) && limitRaw > 0 ? Math.min(60, Math.floor(limitRaw)) : 24;
        const offset = Number.isFinite(offsetRaw) && offsetRaw > 0 ? Math.floor(offsetRaw) : 0;
        return jsonResponse({ ok: true, ads: all.slice(offset, offset + limit).map(M.adCard), total: all.length, limit, offset });
      }

      if (pathname === '/api/ads' && method === 'POST') {
        if (body.consent !== true) throw new ApiError(400, 'Нужно согласие на обработку персональных данных', 'consent');
        const now = new Date();
        const fields = M.validateAdInput(adFieldsFrom(body), { now, districts: state.settings.districts });
        const photos = normalizePhotos(body.photos);
        const iso = now.toISOString();
        const ad = Object.assign({ id: newAdId() }, fields, {
          photos,
          status: 'active',
          publication: 'pending',
          hiddenReason: '',
          createdAt: iso,
          updatedAt: iso,
          publishedAt: null,
          resolvedAt: null,
          closedAt: null,
          reports: []
        });
        state.ads.push(ad);
        persist();
        return jsonResponse({ ok: true, id: ad.id, needsReview: true }, 201);
      }

      let match = /^\/api\/ads\/([a-z0-9-]{4,40})$/.exec(pathname);
      if (match && method === 'GET') {
        const ad = findAd(match[1]);
        if (!ad || !M.isPubliclyVisible(ad)) throw new ApiError(404, 'Объявление не найдено или снято с публикации');
        return jsonResponse({ ok: true, ad: M.adPublic(ad) });
      }

      match = /^\/api\/ads\/([a-z0-9-]{4,40})\/report$/.exec(pathname);
      if (match && method === 'POST') {
        const ad = findAd(match[1]);
        if (!ad || !M.isPubliclyVisible(ad)) throw new ApiError(404, 'Объявление не найдено');
        const reason = M.normalizeReportReason(body.reason);
        if (!Array.isArray(ad.reports)) ad.reports = [];
        ad.reports.push({ reason, at: nowIso() });
        if (ad.reports.length > 50) ad.reports = ad.reports.slice(-50);
        persist();
        return jsonResponse({ ok: true });
      }

      throw new ApiError(404, 'Метод API не найден');
    } catch (err) {
      if (err instanceof M.ValidationError) {
        return jsonResponse({ ok: false, error: err.message, field: err.field || undefined }, 400);
      }
      if (err instanceof ApiError) {
        return jsonResponse({ ok: false, error: err.message, field: err.field || undefined }, err.status);
      }
      if (err && (err.name === 'QuotaExceededError' || err.code === 22)) {
        return jsonResponse({ ok: false, error: 'Хранилище демо-режима в браузере переполнено. Очистите данные сайта в настройках браузера.' }, 507);
      }
      console.error('[static-api]', err);
      return jsonResponse({ ok: false, error: 'Не удалось выполнить запрос в демо-режиме.' }, 500);
    }
  }

  window.fetch = function (input, init) {
    let rawUrl = '';
    try {
      rawUrl = typeof input === 'string' ? input : (input && input.url) || String(input);
    } catch (err) { rawUrl = ''; }
    try {
      const parsed = new URL(rawUrl, location.href);
      if (parsed.pathname === '/api' || parsed.pathname.startsWith('/api/')) {
        return handleApi(parsed.href, init || {});
      }
    } catch (err) { /* не наш запрос */ }
    return origFetch(input, init);
  };
})();
