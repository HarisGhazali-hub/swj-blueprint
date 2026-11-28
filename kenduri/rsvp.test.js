const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizePhone, validateRsvp, buildPayload, countdownParts } = require('./rsvp.js');

const base = { nama: 'Ali', telefon: '012-345 6789', status: 'hadir', dewasa: 2, kanak: 1, ucapan: 'Tahniah' };

test('normalizePhone accepts +60, spaces, dashes', () => {
  assert.equal(normalizePhone('+60 12-345 6789'), '0123456789');
  assert.equal(normalizePhone('60123456789'), '0123456789');
  assert.equal(normalizePhone('011-2345 6789'), '01123456789');
});
test('normalizePhone rejects junk', () => {
  assert.equal(normalizePhone('abc'), null);
  assert.equal(normalizePhone('123'), null);
  assert.equal(normalizePhone(''), null);
});
test('validateRsvp rejects empty nama and bad phone', () => {
  const r = validateRsvp({ ...base, nama: '  ', telefon: 'x' });
  assert.equal(r.ok, false);
  assert.ok(r.errors.nama);
  assert.ok(r.errors.telefon);
});
test('validateRsvp requires status', () => {
  assert.ok(validateRsvp({ ...base, status: '' }).errors.status);
});
test('validateRsvp requires dewasa >= 1 when hadir', () => {
  assert.ok(validateRsvp({ ...base, dewasa: 0 }).errors.dewasa);
  assert.equal(validateRsvp(base).ok, true);
});
test('validateRsvp accepts tidak hadir with no counts', () => {
  assert.equal(validateRsvp({ ...base, status: 'tidak', dewasa: '', kanak: '' }).ok, true);
});
test('buildPayload zeroes counts when tidak hadir', () => {
  const p = buildPayload({ ...base, status: 'tidak', dewasa: 3, kanak: 2 });
  assert.equal(p.dewasa, 0);
  assert.equal(p.kanak, 0);
});
test('buildPayload trims, normalises phone, truncates', () => {
  const p = buildPayload({ ...base, nama: '  ' + 'a'.repeat(200) + ' ', ucapan: 'b'.repeat(900) });
  assert.equal(p.nama.length, 80);
  assert.equal(p.ucapan.length, 500);
  assert.equal(p.telefon, '0123456789');
  assert.equal(p.dewasa, 2);
  assert.equal(p.kanak, 1);
});
test('buildPayload keeps Jawi and emoji intact', () => {
  assert.equal(buildPayload({ ...base, ucapan: 'سلامت 🤲' }).ucapan, 'سلامت 🤲');
});
test('countdownParts done at/after event start', () => {
  const c = countdownParts(new Date('2026-12-05T04:00:00Z'));
  assert.equal(c.done, true);
  assert.equal(c.days, 0);
});
test('countdownParts one day before', () => {
  const c = countdownParts(new Date('2026-12-04T03:00:00Z'));
  assert.equal(c.done, false);
  assert.equal(c.days, 1);
  assert.equal(c.hours, 0);
  assert.equal(c.minutes, 0);
});
