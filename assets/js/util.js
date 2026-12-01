/* ==========================================================================
   CIT Event Registration Portal — shared utilities
   Pure helpers only: dates, formatting, escaping, ids, validation.
   Loaded on every page before any other script.
   ========================================================================== */
(function (global) {
  'use strict';

  var CIT = (global.CIT = global.CIT || {});

  var MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var MONTHS_LONG = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  var DAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  /* ---------------------------------------------------------------- dates */

  function parseDate(value) {
    if (value instanceof Date) return new Date(value.getTime());
    if (value === null || value === undefined || value === '') return null;

    var str = String(value);
    // Date-only strings ("YYYY-MM-DD") must be read as local time, not UTC.
    var dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str);
    if (dateOnly) {
      return new Date(+dateOnly[1], +dateOnly[2] - 1, +dateOnly[3], 0, 0, 0, 0);
    }
    var local = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/.exec(str);
    if (local) {
      return new Date(+local[1], +local[2] - 1, +local[3], +local[4], +local[5], 0, 0);
    }
    var d = new Date(str);
    return isNaN(d.getTime()) ? null : d;
  }

  function startOfDay(date) {
    var d = parseDate(date) || new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }

  function addDays(date, days) {
    var d = parseDate(date) || new Date();
    d.setDate(d.getDate() + days);
    return d;
  }

  function addHours(date, hours) {
    var d = parseDate(date) || new Date();
    d.setHours(d.getHours() + hours);
    return d;
  }

  function startOfToday() {
    return startOfDay(new Date());
  }

  function pad(n) {
    return String(n).padStart(2, '0');
  }

  /** "YYYY-MM-DD" */
  function toISODate(date) {
    var d = parseDate(date);
    if (!d) return '';
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  /** "YYYY-MM-DDTHH:mm" — value accepted by <input type="datetime-local"> */
  function toLocalInput(date) {
    var d = parseDate(date);
    if (!d) return '';
    return toISODate(d) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  /** Whole days between today and the given date (negative = past). */
  function daysFromToday(date) {
    var target = startOfDay(date);
    var today = startOfToday();
    return Math.round((target - today) / 86400000);
  }

  function isPast(date) {
    var d = parseDate(date);
    if (!d) return false;
    return d.getTime() < Date.now();
  }

  /** "Fri, 11 Dec 2026" */
  function fmtDate(date) {
    var d = parseDate(date);
    if (!d) return '—';
    return DAYS_LONG[d.getDay()].slice(0, 3) + ', ' + d.getDate() + ' ' +
      MONTHS_SHORT[d.getMonth()] + ' ' + d.getFullYear();
  }

  /** "Friday, 11 December 2026" */
  function fmtDateLong(date) {
    var d = parseDate(date);
    if (!d) return '—';
    return DAYS_LONG[d.getDay()] + ', ' + d.getDate() + ' ' +
      MONTHS_LONG[d.getMonth()] + ' ' + d.getFullYear();
  }

  /** "9:00 AM" */
  function fmtTime(value) {
    var d = parseDate(value);
    if (!d) return '—';
    var h = d.getHours();
    var suffix = h >= 12 ? 'PM' : 'AM';
    var hour12 = h % 12 === 0 ? 12 : h % 12;
    var mins = d.getMinutes();
    return hour12 + ':' + pad(mins) + ' ' + suffix;
  }

  /** "9:00 AM – 5:00 PM" */
  function fmtTimeRange(start, end) {
    if (!start) return '—';
    if (!end) return fmtTime(start);
    return fmtTime(start) + ' – ' + fmtTime(end);
  }

  /** "11 Dec, 5:00 PM" */
  function fmtDateTimeShort(value) {
    var d = parseDate(value);
    if (!d) return '—';
    return d.getDate() + ' ' + MONTHS_SHORT[d.getMonth()] + ', ' + fmtTime(d);
  }

  /** "11 December 2026, 5:00 PM" */
  function fmtDateTimeLong(value) {
    var d = parseDate(value);
    if (!d) return '—';
    return d.getDate() + ' ' + MONTHS_LONG[d.getMonth()] + ' ' + d.getFullYear() + ', ' + fmtTime(d);
  }

  /** "Today" / "Tomorrow" / "in 4 days" / "3 days ago" */
  function relativeDay(date) {
    var diff = daysFromToday(date);
    if (diff === 0) return 'Today';
    if (diff === 1) return 'Tomorrow';
    if (diff === -1) return 'Yesterday';
    if (diff > 1) return 'in ' + diff + ' days';
    return Math.abs(diff) + ' days ago';
  }

  /** "Closes in 3 days" — used for deadlines. */
  function deadlineNote(deadline) {
    var d = parseDate(deadline);
    if (!d) return '';
    var diff = daysFromToday(d);
    if (d.getTime() < Date.now()) return 'Deadline passed';
    var hours = Math.round((d.getTime() - Date.now()) / 3600000);
    if (hours <= 1) return 'Closes in under an hour';
    if (hours < 24) return 'Closes in ' + hours + ' hours';
    if (diff === 1) return 'Closes tomorrow';
    return 'Closes in ' + diff + ' days';
  }

  /* --------------------------------------------------------- string utils */

  function escapeHtml(value) {
    if (value === null || value === undefined) return '';
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function initials(name) {
    var parts = String(name || '')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (!parts.length) return '??';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function titleCase(str) {
    return String(str || '')
      .toLowerCase()
      .replace(/(^|\s|-)([a-z])/g, function (m, p, c) {
        return p + c.toUpperCase();
      });
  }

  function truncate(str, max) {
    var s = String(str || '');
    if (s.length <= max) return s;
    return s.slice(0, Math.max(0, max - 1)).replace(/[,;:\s]\S*$/, '') + '…';
  }

  function pluralise(count, singular, plural) {
    return count === 1 ? singular : plural || singular + 's';
  }

  function slugify(str) {
    return String(str || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60);
  }

  /* ----------------------------------------------------------- validation */

  var CIT_EMAIL_RE = /^[a-z0-9](?:[a-z0-9._%+-]*[a-z0-9])?@cit\.edu\.in$/i;
  var ROLL_RE = /^\d{12}$/;
  var PHONE_RE = /^[6-9]\d{9}$/;

  function normaliseEmail(value) {
    return String(value || '').trim().toLowerCase();
  }

  function isValidCITEmail(value) {
    return CIT_EMAIL_RE.test(normaliseEmail(value));
  }

  function normaliseRoll(value) {
    return String(value || '').replace(/[\s-]/g, '').toUpperCase();
  }

  function isValidRoll(value) {
    return ROLL_RE.test(normaliseRoll(value));
  }

  function normalisePhone(value) {
    var digits = String(value || '').replace(/[^\d]/g, '');
    if (digits.length === 12 && digits.indexOf('91') === 0) digits = digits.slice(2);
    if (digits.length === 11 && digits.charAt(0) === '0') digits = digits.slice(1);
    return digits;
  }

  function isValidPhone(value) {
    return PHONE_RE.test(normalisePhone(value));
  }

  function fmtPhone(value) {
    var d = normalisePhone(value);
    if (d.length !== 10) return value || '—';
    return '+91 ' + d.slice(0, 5) + ' ' + d.slice(5);
  }

  function isValidName(value) {
    var v = String(value || '').trim();
    return v.length >= 2 && v.length <= 70 && /[a-zA-Z\u00C0-\u024F]/.test(v);
  }

  function isValidYear(value) {
    return ['I Year', 'II Year', 'III Year', 'IV Year'].indexOf(value) !== -1;
  }

  /* ------------------------------------------------------------------ ids */

  function randomId(prefix, length) {
    var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    var out = '';
    for (var i = 0; i < (length || 5); i++) {
      out += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return (prefix || '') + out;
  }

  function uid(prefix) {
    return (prefix || 'id') + '-' + Date.now().toString(36) + '-' +
      Math.random().toString(36).slice(2, 7);
  }

  /* -------------------------------------------------------------- exports */

  CIT.util = {
    MONTHS_SHORT: MONTHS_SHORT,
    MONTHS_LONG: MONTHS_LONG,
    parseDate: parseDate,
    startOfDay: startOfDay,
    startOfToday: startOfToday,
    addDays: addDays,
    addHours: addHours,
    toISODate: toISODate,
    toLocalInput: toLocalInput,
    daysFromToday: daysFromToday,
    isPast: isPast,
    fmtDate: fmtDate,
    fmtDateLong: fmtDateLong,
    fmtTime: fmtTime,
    fmtTimeRange: fmtTimeRange,
    fmtDateTimeShort: fmtDateTimeShort,
    fmtDateTimeLong: fmtDateTimeLong,
    relativeDay: relativeDay,
    deadlineNote: deadlineNote,
    escapeHtml: escapeHtml,
    initials: initials,
    titleCase: titleCase,
    truncate: truncate,
    pluralise: pluralise,
    slugify: slugify,
    normaliseEmail: normaliseEmail,
    isValidCITEmail: isValidCITEmail,
    normaliseRoll: normaliseRoll,
    isValidRoll: isValidRoll,
    normalisePhone: normalisePhone,
    isValidPhone: isValidPhone,
    fmtPhone: fmtPhone,
    isValidName: isValidName,
    isValidYear: isValidYear,
    randomId: randomId,
    uid: uid
  };
})(window);
