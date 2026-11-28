/* Majlis Kesyukuran — RSVP helpers + browser wiring */
(function (root) {
  'use strict';

  // ===== Tetapan (isi selepas deploy) =====
  var SCRIPT_URL = ''; // URL Web App Google Apps Script
  var HOST_NAME = '';  // contoh: 'Keluarga Ahmad'. Kosong = tidak dipaparkan.
  var EVENT_START = new Date('2026-12-05T11:00:00+08:00');

  var NAMA_MAX = 80;
  var UCAPAN_MAX = 500;

  function normalizePhone(raw) {
    var d = String(raw == null ? '' : raw).replace(/[^\d]/g, '');
    if (d.indexOf('60') === 0) d = '0' + d.slice(2);
    if (d.charAt(0) !== '0') return null;
    if (d.length < 9 || d.length > 11) return null;
    return d;
  }

  function toCount(v) {
    var n = parseInt(v, 10);
    return isNaN(n) || n < 0 ? 0 : Math.min(n, 50);
  }

  function validateRsvp(input) {
    var errors = {};
    if (!String(input.nama || '').trim()) errors.nama = 'Sila isi nama anda.';
    if (!normalizePhone(input.telefon)) errors.telefon = 'Sila isi nombor telefon yang sah (cth: 012-345 6789).';
    if (input.status !== 'hadir' && input.status !== 'tidak') errors.status = 'Sila pilih sama ada anda dapat hadir.';
    if (input.status === 'hadir' && toCount(input.dewasa) < 1) errors.dewasa = 'Sekurang-kurangnya 1 orang dewasa.';
    return { ok: Object.keys(errors).length === 0, errors: errors };
  }

  function buildPayload(input) {
    var hadir = input.status === 'hadir';
    return {
      nama: Array.from(String(input.nama || '').trim()).slice(0, NAMA_MAX).join(''),
      telefon: normalizePhone(input.telefon) || '',
      status: hadir ? 'hadir' : 'tidak',
      dewasa: hadir ? toCount(input.dewasa) : 0,
      kanak: hadir ? toCount(input.kanak) : 0,
      ucapan: Array.from(String(input.ucapan || '').trim()).slice(0, UCAPAN_MAX).join('')
    };
  }

  function countdownParts(now, target) {
    var t = target || EVENT_START;
    var diff = t.getTime() - now.getTime();
    if (diff <= 0) return { done: true, days: 0, hours: 0, minutes: 0, seconds: 0 };
    var s = Math.floor(diff / 1000);
    return {
      done: false,
      days: Math.floor(s / 86400),
      hours: Math.floor((s % 86400) / 3600),
      minutes: Math.floor((s % 3600) / 60),
      seconds: s % 60
    };
  }

  var api = {
    normalizePhone: normalizePhone,
    validateRsvp: validateRsvp,
    buildPayload: buildPayload,
    countdownParts: countdownParts
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
    return;
  }

  // ===== Browser wiring =====
  root.RSVP = api;
  /* WIRING */
})(typeof window !== 'undefined' ? window : this);
