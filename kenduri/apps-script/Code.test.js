const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const vm = require('vm');
const path = require('path');

const ctx = {};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, 'Code.gs'), 'utf8'), ctx);

const d = new Date('2026-12-01T10:00:00Z');
const p = { nama: 'Ali', telefon: '0123456789', status: 'hadir', dewasa: 2, kanak: 1, ucapan: '@x' };

test('sanitizeCell neutralises formulas', () => {
  assert.equal(ctx.sanitizeCell('=1+1'), "'=1+1");
  assert.equal(ctx.sanitizeCell('+60'), "'+60");
  assert.equal(ctx.sanitizeCell('-x'), "'-x");
  assert.equal(ctx.sanitizeCell('Salam'), 'Salam');
  assert.equal(ctx.sanitizeCell(null), '');
});
test('buildRow shape and totals', () => {
  const r = ctx.buildRow(p, d);
  assert.equal(r.length, 8);
  assert.equal(r[0], d);
  assert.equal(r[1], 'Ali');
  assert.equal(r[2], "'0123456789");
  assert.equal(r[3], 'Hadir');
  assert.equal(r[6], 3);
  assert.equal(r[7], "'@x");
});
test('buildRow tidak hadir zeroes counts', () => {
  const r = ctx.buildRow({ ...p, status: 'tidak', dewasa: 5, kanak: 4 }, d);
  assert.equal(r[3], 'Tidak Hadir');
  assert.equal(r[4], 0);
  assert.equal(r[6], 0);
});
test('buildRow clamps bad counts and long text', () => {
  const r = ctx.buildRow({ ...p, dewasa: 'abc', kanak: -3, nama: 'n'.repeat(300), ucapan: 'u'.repeat(2000) }, d);
  assert.equal(r[4], 0);
  assert.equal(r[5], 0);
  assert.equal(r[1].length, 80);
  assert.equal(r[7].length, 500);
});
test('isSpam detects honeypot', () => {
  assert.equal(ctx.isSpam({ website: 'http://spam' }), true);
  assert.equal(ctx.isSpam({ website: '' }), false);
});
