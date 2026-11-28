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
  function ready(fn) {
    if (document.readyState !== 'loading') fn(); else document.addEventListener('DOMContentLoaded', fn);
  }

  ready(function () {
    var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
    var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

    // Host line
    var host = $('#host-line');
    if (host && HOST_NAME) { host.textContent = HOST_NAME; host.hidden = false; }

    // Reveal on scroll
    var reveals = $$('.reveal');
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
        });
      }, { threshold: 0.08 });
      reveals.forEach(function (el) { io.observe(el); });
    } else {
      reveals.forEach(function (el) { el.classList.add('in'); });
    }

    // Countdown
    var cd = $('#countdown');
    var timer = null;
    var pad = function (n) { return n < 10 ? '0' + n : String(n); };
    function tick() {
      var c = countdownParts(new Date());
      if (c.done) {
        var msg = document.createElement('p');
        msg.className = 'countdown-done';
        msg.textContent = Date.now() > EVENT_START.getTime() + 6 * 3600e3
          ? 'Terima kasih kerana meraikan bersama kami.'
          : 'Majlis sedang berlangsung — jemput datang!';
        cd.parentNode.insertBefore(msg, cd);
        cd.style.display = 'none';
        if (timer) clearInterval(timer);
        return false;
      }
      ['days', 'hours', 'minutes', 'seconds'].forEach(function (u) {
        $('[data-unit="' + u + '"]', cd).textContent = u === 'days' ? String(c[u]) : pad(c[u]);
      });
      return true;
    }
    if (cd && tick()) timer = setInterval(tick, 1000);

    // Form
    var form = $('#rsvp-form');
    var counts = $('#counts');
    var btn = $('#submit-btn');
    var formErr = $('#form-error');
    var thanks = $('#thanks');
    var sending = false;

    function values() {
      var st = $('input[name="status"]:checked', form);
      return {
        nama: form.nama.value, telefon: form.telefon.value, status: st ? st.value : '',
        dewasa: form.dewasa.value, kanak: form.kanak.value, ucapan: form.ucapan.value,
        website: form.website.value
      };
    }

    function showErrors(errors) {
      $$('[data-field]', form).forEach(function (f) { f.classList.remove('invalid'); });
      $$('[data-err]', form).forEach(function (e) { e.textContent = ''; });
      var keys = Object.keys(errors);
      keys.forEach(function (k) {
        var f = $('[data-field="' + k + '"]', form);
        var e = $('[data-err="' + k + '"]', form);
        if (f) f.classList.add('invalid');
        if (e) e.textContent = errors[k];
      });
      if (keys.length) {
        var el = $('[data-field="' + keys[0] + '"]', form);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          var inp = $('input,textarea', el);
          if (inp) inp.focus({ preventScroll: true });
        }
      }
    }

    $$('input[name="status"]', form).forEach(function (r) {
      r.addEventListener('change', function () {
        var hadir = $('#st-hadir').checked;
        counts.hidden = !hadir;
        if (hadir && toCount(form.dewasa.value) < 1) form.dewasa.value = 1;
      });
    });

    $$('[data-step]', form).forEach(function (b) {
      b.addEventListener('click', function () {
        var name = b.getAttribute('data-for');
        var inp = form[name];
        var min = name === 'dewasa' ? 1 : 0;
        inp.value = Math.max(min, Math.min(50, toCount(inp.value) + parseInt(b.getAttribute('data-step'), 10)));
      });
    });

    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (sending) return;
      formErr.hidden = true;
      var v = values();
      var check = validateRsvp(v);
      showErrors(check.errors);
      if (!check.ok) return;

      var payload = buildPayload(v);
      payload.website = v.website;

      if (!SCRIPT_URL) {
        formErr.textContent = 'Sistem RSVP belum diaktifkan. Sila cuba sebentar lagi atau hubungi tuan rumah.';
        formErr.hidden = false;
        return;
      }

      sending = true;
      btn.disabled = true;
      btn.textContent = 'Menghantar…';

      fetch(SCRIPT_URL, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload)
      }).then(function () {
        form.hidden = true;
        $('#thanks-msg').textContent = payload.status === 'hadir'
          ? 'Terima kasih, ' + payload.nama + '! Kami menantikan kehadiran ' + (payload.dewasa + payload.kanak) + ' orang daripada keluarga anda.'
          : 'Terima kasih, ' + payload.nama + ', atas makluman dan doa anda. Semoga kita bertemu lain kali.';
        thanks.hidden = false;
        thanks.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, function () {
        formErr.textContent = 'Maaf, RSVP tidak berjaya dihantar. Sila semak sambungan internet dan tekan "Hantar RSVP" sekali lagi.';
        formErr.hidden = false;
      }).then(function () {
        sending = false;
        btn.disabled = false;
        btn.textContent = 'Hantar RSVP';
      });
    });

    $('#again-btn').addEventListener('click', function (ev) {
      ev.preventDefault();
      form.reset();
      counts.hidden = true;
      showErrors({});
      thanks.hidden = true;
      form.hidden = false;
      form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
})(typeof window !== 'undefined' ? window : this);
