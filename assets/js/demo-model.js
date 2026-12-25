/* Сгенерировано из shared/model.js для статической демо-сборки. Не редактировать вручную. */
(function () {
  const module = { exports: {} };
  const exports = module.exports;
'use strict';

/* ---------- константы ---------- */

const AD_TYPES = [
  { id: 'lost', label: 'Потерялся' },
  { id: 'found', label: 'Найден' }
];

const DEFAULT_DISTRICTS = ['Центр', 'Старый район', 'Новый район', 'Монтажников', 'Другой район'];

const AD_STATUSES = ['active', 'resolved', 'closed'];
const PUBLICATIONS = ['published', 'pending', 'hidden'];

const REPORT_REASONS = [
  { id: 'spam', label: 'Спам или реклама' },
  { id: 'fake', label: 'Недостоверная информация' },
  { id: 'cruelty', label: 'Жестокое обращение' },
  { id: 'other', label: 'Другое' }
];

const AD_LIMITS = {
  titleMin: 4, titleMax: 90,
  animalMin: 2, animalMax: 40,
  petNameMax: 40,
  breedMin: 2, breedMax: 80,
  descriptionMin: 10, descriptionMax: 1500,
  placeMin: 3, placeMax: 140,
  districtMax: 40,
  contactNameMax: 40,
  minDate: '2015-01-01',
  maxPhotos: 8,
  maxPhotoBytes: 1.5 * 1024 * 1024
};

/* ---------- ошибки ---------- */

class ValidationError extends Error {
  constructor(message, field) {
    super(message);
    this.name = 'ValidationError';
    this.field = field || null;
  }
}

function fail(field, message) {
  throw new ValidationError(message, field);
}

/* ---------- даты (Глазов = UTC+4) ---------- */

function localIsoDate(date) {
  const base = date instanceof Date ? date.getTime() : Date.now();
  return new Date(base + 4 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function isValidIsoDate(value) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ''));
  if (!m) return false;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (y < 2000 || y > 2100 || mo < 1 || mo > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d;
}

/* ---------- телефон ---------- */

function normalizePhone(value) {
  if (typeof value !== 'string' && typeof value !== 'number') return null;
  let digits = String(value).replace(/\D/g, '');
  if (digits.length === 11 && digits[0] === '8') digits = '7' + digits.slice(1);
  else if (digits.length === 10 && digits[0] === '9') digits = '7' + digits;
  if (!/^79\d{9}$/.test(digits)) return null;
  return '+' + digits;
}

function formatPhone(norm) {
  const digits = String(norm || '').replace(/\D/g, '');
  if (digits.length !== 11) return String(norm || '');
  return `+7 (${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7, 9)}-${digits.slice(9, 11)}`;
}

function maskPhone(norm) {
  const digits = String(norm || '').replace(/\D/g, '');
  if (digits.length !== 11) return String(norm || '');
  return `+7 (${digits.slice(1, 4)}) •••-••-${digits.slice(9, 11)}`;
}

function phoneDigits(norm) {
  return String(norm || '').replace(/\D/g, '').slice(-10);
}

/* ---------- очистка текста ---------- */

function toLine(value) {
  return String(value == null ? '' : value)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u00AD]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function toMultiline(value) {
  return String(value == null ? '' : value)
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u00AD]/g, ' ')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function cleanLine(value, max) {
  return toLine(value).slice(0, max);
}

function cleanMultiline(value, max) {
  return toMultiline(value).slice(0, max);
}

/* ---------- настройки сайта ---------- */

function defaultSettingsObject() {
  return {
    siteName: 'В Добрые Руки — Глазов',
    communityName: 'Бездомные животные "В ДОБРЫЕ РУКИ" г. Глазов',
    tagline: 'Потеряшки, найденные питомцы и помощь бездомным животным',
    vkUrl: 'https://vk.ru/bf.b.j.glazov',
    phones: ['+79821185810'],
    districts: DEFAULT_DISTRICTS.slice(),
    help: {
      lead: 'В сообществе живут десятки хвостиков — каждый со своей историей, каждый очень хочет быть сытым и любимым. Помочь можно кормом, лекарствами, передержкой или помощью с лечением и стерилизацией.',
      card: '',
      recipient: '',
      cardPhone: '',
      note: '',
      food: 'Корм для кошек и собак\nНаполнитель и пелёнки\nЛекарства и средства на лечение\nПомощь с передержкой и стерилизацией'
    }
  };
}

function normalizeCard(value) {
  const digits = String(value == null ? '' : value).replace(/\D/g, '');
  if (digits.length !== 16) return null;
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

function normalizeSettings(input, prev) {
  const src = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
  const base = prev || defaultSettingsObject();
  const pickStr = (key, fallback) => (src[key] !== undefined ? src[key] : fallback);
  const out = {};

  out.siteName = toLine(pickStr('siteName', base.siteName));
  if (out.siteName.length < 2) fail('siteName', 'Название сайта — минимум 2 символа');
  if (out.siteName.length > 60) fail('siteName', 'Название сайта — не длиннее 60 символов');

  out.communityName = toLine(pickStr('communityName', base.communityName));
  if (out.communityName.length < 2) fail('communityName', 'Название сообщества — минимум 2 символа');
  if (out.communityName.length > 90) fail('communityName', 'Название сообщества — не длиннее 90 символов');

  out.tagline = toLine(pickStr('tagline', base.tagline));
  if (out.tagline.length < 2) fail('tagline', 'Подзаголовок — минимум 2 символа');
  if (out.tagline.length > 140) fail('tagline', 'Подзаголовок — не длиннее 140 символов');

  out.vkUrl = toLine(pickStr('vkUrl', base.vkUrl));
  if (!/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(?:[/?#][^\s]*)?$/i.test(out.vkUrl) || out.vkUrl.length > 200) {
    fail('vkUrl', 'Ссылка на сообщество должна начинаться с https:// и быть не длиннее 200 символов');
  }

  const rawPhones = pickStr('phones', base.phones);
  if (!Array.isArray(rawPhones)) fail('phones', 'Список телефонов должен быть массивом');
  const phones = [];
  rawPhones.forEach((p, i) => {
    const norm = normalizePhone(String(p == null ? '' : p));
    if (!norm) fail('phones', `Телефон №${i + 1}: нужен российский мобильный номер, например +7 912 123-45-67`);
    if (!phones.includes(norm)) phones.push(norm);
  });
  if (phones.length < 1) fail('phones', 'Укажите хотя бы один телефон сообщества');
  if (phones.length > 4) fail('phones', 'Можно указать не больше 4 телефонов');
  out.phones = phones;

  const baseDistricts = Array.isArray(base.districts) && base.districts.length ? base.districts : DEFAULT_DISTRICTS.slice();
  const rawDistricts = pickStr('districts', baseDistricts);
  if (!Array.isArray(rawDistricts)) fail('districts', 'Список районов должен быть массивом');
  const districts = [];
  rawDistricts.forEach((d, i) => {
    const name = toLine(d);
    if (name.length < 2) fail('districts', `Район №${i + 1}: название — минимум 2 символа`);
    if (name.length > 40) fail('districts', `Район №${i + 1}: название — не длиннее 40 символов`);
    if (!districts.some((x) => x.toLowerCase() === name.toLowerCase())) districts.push(name);
  });
  if (!districts.length) fail('districts', 'Добавьте хотя бы один район города');
  if (districts.length > 30) fail('districts', 'Можно указать не больше 30 районов');
  out.districts = districts;

  const helpSrc = src.help && typeof src.help === 'object' && !Array.isArray(src.help) ? src.help : {};
  const helpBase = base.help || defaultSettingsObject().help;
  const h = {};
  h.lead = cleanMultiline(helpSrc.lead !== undefined ? helpSrc.lead : helpBase.lead, 700);
  if (h.lead.length < 10) fail('help.lead', 'Текст о помощи — минимум 10 символов');
  if (toMultiline(helpSrc.lead !== undefined ? helpSrc.lead : helpBase.lead).length > 600) fail('help.lead', 'Текст о помощи — не длиннее 600 символов');

  const rawCard = toLine(helpSrc.card !== undefined ? helpSrc.card : helpBase.card);
  h.card = rawCard ? normalizeCard(rawCard) : '';
  if (rawCard && !h.card) fail('help.card', 'Номер карты должен содержать 16 цифр');

  h.recipient = toLine(helpSrc.recipient !== undefined ? helpSrc.recipient : helpBase.recipient);
  if (h.recipient.length > 80) fail('help.recipient', 'Имя получателя — не длиннее 80 символов');
  if (h.card && h.recipient.length < 2) fail('help.recipient', 'Укажите получателя перевода');

  const cardPhoneRaw = toLine(helpSrc.cardPhone !== undefined ? helpSrc.cardPhone : helpBase.cardPhone);
  h.cardPhone = cardPhoneRaw ? normalizePhone(cardPhoneRaw) : '';
  if (cardPhoneRaw && !h.cardPhone) fail('help.cardPhone', 'Телефон, привязанный к карте, указан неверно');

  h.note = cleanLine(helpSrc.note !== undefined ? helpSrc.note : helpBase.note, 140);
  h.food = cleanMultiline(helpSrc.food !== undefined ? helpSrc.food : helpBase.food, 320);
  if (h.food.length < 2) fail('help.food', 'Перечислите, чем можно помочь животным');
  out.help = h;

  return out;
}

/* ---------- объявления ---------- */

function validateAdInput(input, opts) {
  const src = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
  const now = opts && opts.now instanceof Date ? opts.now : new Date();
  const today = localIsoDate(now);
  const out = {};

  const type = String(src.type || '');
  if (!AD_TYPES.some((t) => t.id === type)) fail('type', 'Выберите, что произошло: питомец потерялся или вы его нашли');
  out.type = type;

  const animal = toLine(src.animal);
  if (animal.length < AD_LIMITS.animalMin) fail('animal', 'Укажите, кто потерялся или найден — например, кошка или собака');
  if (animal.length > AD_LIMITS.animalMax) fail('animal', `Животное — не длиннее ${AD_LIMITS.animalMax} символов`);
  out.animal = animal;

  const title = toLine(src.title);
  if (title.length < AD_LIMITS.titleMin) fail('title', `Заголовок слишком короткий — минимум ${AD_LIMITS.titleMin} символа`);
  if (title.length > AD_LIMITS.titleMax) fail('title', `Заголовок — не длиннее ${AD_LIMITS.titleMax} символов`);
  out.title = title;

  const petName = toLine(src.petName);
  if (petName.length > AD_LIMITS.petNameMax) fail('petName', `Кличка — не длиннее ${AD_LIMITS.petNameMax} символов`);
  out.petName = petName;

  const breed = toLine(src.breed);
  if (breed.length < AD_LIMITS.breedMin) fail('breed', 'Опишите породу и окрас — хотя бы пару слов');
  if (breed.length > AD_LIMITS.breedMax) fail('breed', `Порода и окрас — не длиннее ${AD_LIMITS.breedMax} символов`);
  out.breed = breed;

  const description = toMultiline(src.description);
  if (description.length < AD_LIMITS.descriptionMin) fail('description', 'Расскажите о питомце подробнее — минимум 10 символов');
  if (description.length > AD_LIMITS.descriptionMax) fail('description', `Описание — не длиннее ${AD_LIMITS.descriptionMax} символов`);
  out.description = description;

  const dateEvent = String(src.dateEvent || '').trim();
  if (!isValidIsoDate(dateEvent)) fail('dateEvent', 'Укажите дату в формате ГГГГ-ММ-ДД');
  if (dateEvent > today) fail('dateEvent', 'Дата события не может быть в будущем');
  if (dateEvent < AD_LIMITS.minDate) fail('dateEvent', 'Дата события слишком давняя');
  out.dateEvent = dateEvent;

  const place = toLine(src.place);
  if (place.length < AD_LIMITS.placeMin) fail('place', 'Укажите место: улицу, ориентир или ближайшие дома');
  if (place.length > AD_LIMITS.placeMax) fail('place', `Место — не длиннее ${AD_LIMITS.placeMax} символов`);
  out.place = place;

  // Район города: пользователь выбирает из списка, который администратор задал в настройках.
  const rawDistrict = toLine(src.district);
  if (!rawDistrict) fail('district', 'Выберите район города из списка');
  if (rawDistrict.length > AD_LIMITS.districtMax) fail('district', `Район — не длиннее ${AD_LIMITS.districtMax} символов`);
  const allowedDistricts = opts && Array.isArray(opts.districts) ? opts.districts : null;
  if (allowedDistricts) {
    const found = allowedDistricts.find((d) => String(d).toLowerCase() === rawDistrict.toLowerCase());
    if (!found) fail('district', 'Выберите район из списка, который задан в настройках');
    out.district = found;
  } else {
    out.district = rawDistrict;
  }

  const contactName = toLine(src.contactName);
  if (contactName.length > AD_LIMITS.contactNameMax) fail('contactName', `Имя — не длиннее ${AD_LIMITS.contactNameMax} символов`);
  out.contactName = contactName;

  const phone = normalizePhone(src.phone);
  if (!phone) fail('phone', 'Укажите российский мобильный телефон: +7 9XX XXX-XX-XX');
  out.phone = phone;

  return out;
}

/* ---------- фотографии ---------- */

function isAllowedPhotoUrl(url) {
  const s = String(url || '');
  if (/^\/uploads\/[a-f0-9]{16,40}\.(webp|jpg|png)$/.test(s)) return true;
  if (/^\/assets\/img\/demo\/[a-z0-9-]{1,40}\.webp$/.test(s)) return true;
  return false;
}

function decodeImageDataUrl(dataUrl) {
  const match = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=\s]+)$/.exec(String(dataUrl || ''));
  if (!match) fail('photos', 'Поддерживаются изображения PNG, JPEG и WebP');
  const mime = match[1];
  let buffer;
  try {
    buffer = Buffer.from(match[2].replace(/\s+/g, ''), 'base64');
  } catch (err) {
    buffer = null;
  }
  if (!buffer || buffer.length < 32) fail('photos', 'Файл изображения пустой или повреждён');
  if (buffer.length > AD_LIMITS.maxPhotoBytes) fail('photos', 'Каждое фото должно быть не больше 1,5 МБ');
  const isPng = buffer.length > 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const isJpeg = buffer.length > 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isWebp = buffer.length > 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP';
  const actual = mime === 'png' ? isPng : mime === 'jpeg' ? isJpeg : isWebp;
  if (!actual) fail('photos', 'Содержимое файла не похоже на изображение');
  return { mime, ext: mime === 'jpeg' ? 'jpg' : mime, buffer };
}

/* ---------- сериализация ---------- */

function animalLabel(ad) {
  return ad && ad.animal ? String(ad.animal) : 'Животное';
}

function typeLabel(id) {
  return (AD_TYPES.find((t) => t.id === id) || {}).label || '';
}

function isPubliclyVisible(ad) {
  return Boolean(ad) && ad.publication === 'published' && ad.status !== 'closed';
}

function adCard(ad) {
  return {
    id: ad.id,
    type: ad.type,
    animal: ad.animal,
    title: ad.title,
    petName: ad.petName || '',
    breed: ad.breed || '',
    district: ad.district,
    place: ad.place,
    dateEvent: ad.dateEvent,
    status: ad.status,
    photos: Array.isArray(ad.photos) ? ad.photos.slice(0, AD_LIMITS.maxPhotos) : [],
    createdAt: ad.createdAt,
    resolvedAt: ad.resolvedAt || null
  };
}

function adPublic(ad) {
  const card = adCard(ad);
  return Object.assign(card, {
    description: ad.description || '',
    contactName: ad.contactName || '',
    phone: ad.phone || '',
    updatedAt: ad.updatedAt || ad.createdAt
  });
}

/* ---------- фильтрация и поиск ---------- */

function normalizeSearch(value) {
  return String(value == null ? '' : value).toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();
}

function haystack(ad) {
  return normalizeSearch([
    ad.title, ad.petName, ad.breed, ad.description, ad.place, ad.district,
    ad.animal, typeLabel(ad.type)
  ].join(' '));
}

function filterPublicAds(ads, filters) {
  const f = filters || {};
  const status = f.status === 'resolved' || f.status === 'active' ? f.status : 'all';
  const type = AD_TYPES.some((t) => t.id === f.type) ? f.type : '';
  const animal = String(f.animal == null ? '' : f.animal).trim().toLowerCase();
  const district = String(f.district == null ? '' : f.district).trim().toLowerCase();
  const tokens = normalizeSearch(f.q).split(' ').filter(Boolean).slice(0, 6);

  let out = (Array.isArray(ads) ? ads : []).filter((ad) => ad && ad.publication === 'published' && ad.status !== 'closed');
  if (status === 'active') out = out.filter((ad) => ad.status === 'active');
  else if (status === 'resolved') out = out.filter((ad) => ad.status === 'resolved');
  if (type) out = out.filter((ad) => ad.type === type);
  if (animal) out = out.filter((ad) => String(ad.animal || '').toLowerCase() === animal);
  if (district) out = out.filter((ad) => String(ad.district || '').toLowerCase() === district);
  if (tokens.length) {
    out = out.filter((ad) => {
      const hay = haystack(ad);
      return tokens.every((t) => hay.includes(t));
    });
  }
  out.sort((a, b) => {
    const sa = a.status === 'active' ? 0 : 1;
    const sb = b.status === 'active' ? 0 : 1;
    if (sa !== sb) return sa - sb;
    if (a.dateEvent !== b.dateEvent) return a.dateEvent < b.dateEvent ? 1 : -1;
    const ca = String(a.createdAt || '');
    const cb = String(b.createdAt || '');
    if (ca !== cb) return ca < cb ? 1 : -1;
    return String(a.id).localeCompare(String(b.id));
  });
  return out;
}

function normalizeReportReason(value) {
  const id = String(value || '');
  if (!REPORT_REASONS.some((r) => r.id === id)) fail('reason', 'Выберите причину жалобы');
  return id;
}

function statusTimestamps(ad, newStatus, nowIso) {
  if (!AD_STATUSES.includes(newStatus)) fail('status', 'Неизвестный статус объявления');
  if (newStatus === ad.status) return;
  ad.status = newStatus;
  if (newStatus === 'resolved') {
    ad.resolvedAt = nowIso;
    ad.closedAt = null;
  } else if (newStatus === 'closed') {
    ad.closedAt = nowIso;
  } else {
    ad.resolvedAt = null;
    ad.closedAt = null;
  }
}

module.exports = {
  AD_TYPES, DEFAULT_DISTRICTS, AD_STATUSES, PUBLICATIONS, REPORT_REASONS, AD_LIMITS,
  ValidationError, fail,
  localIsoDate, isValidIsoDate,
  normalizePhone, formatPhone, maskPhone, phoneDigits,
  toLine, toMultiline, cleanLine, cleanMultiline,
  defaultSettingsObject, normalizeSettings, normalizeCard,
  validateAdInput, isAllowedPhotoUrl, decodeImageDataUrl,
  animalLabel, typeLabel, isPubliclyVisible, adCard, adPublic,
  normalizeSearch, filterPublicAds, normalizeReportReason, statusTimestamps
};

  window.BGModel = module.exports;
})();
