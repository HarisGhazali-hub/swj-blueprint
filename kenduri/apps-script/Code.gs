/**
 * Majlis Kesyukuran — penerima RSVP (Google Apps Script)
 *
 * Cara guna: buka Google Sheet "RSVP Majlis Kesyukuran" → Extensions → Apps Script,
 * paste fail ini, Save, kemudian Deploy → New deployment → Web app
 * (Execute as: Me, Who has access: Anyone). Salin URL Web app ke SCRIPT_URL dalam rsvp.js.
 * (Sheet sudah disediakan; setupSheet() hanya perlu jika tab RSVP/Ringkasan terpadam.)
 */

var SHEET_ID = '1DwNFgqjouXNtPYC_QqzL3jWoe7QMSbVw0mflBFSneak'; // Google Sheet "RSVP Majlis Kesyukuran"
var SHEET_RSVP = 'RSVP';
var SHEET_SUMMARY = 'Ringkasan';
var HEADERS = ['Masa', 'Nama', 'Telefon', 'Status', 'Dewasa', 'Kanak-kanak', 'Jumlah', 'Ucapan'];
var NAMA_MAX = 80;
var UCAPAN_MAX = 500;

function sanitizeCell(v) {
  if (v === null || v === undefined) return '';
  var s = String(v);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function clampText(v, max) {
  return Array.from(String(v === null || v === undefined ? '' : v).trim()).slice(0, max).join('');
}

function toCount(v) {
  var n = parseInt(v, 10);
  return isNaN(n) || n < 0 ? 0 : Math.min(n, 50);
}

function isSpam(p) {
  return !!(p && p.website && String(p.website).trim());
}

function buildRow(p, now) {
  var hadir = p.status === 'hadir';
  var dewasa = hadir ? toCount(p.dewasa) : 0;
  var kanak = hadir ? toCount(p.kanak) : 0;
  return [
    now,
    sanitizeCell(clampText(p.nama, NAMA_MAX)),
    "'" + clampText(p.telefon, 20).replace(/[^\d]/g, ''), // kekalkan 0 di depan
    hadir ? 'Hadir' : 'Tidak Hadir',
    dewasa,
    kanak,
    dewasa + kanak,
    sanitizeCell(clampText(p.ucapan, UCAPAN_MAX))
  ];
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  return jsonOut({ ok: true, service: 'RSVP Majlis Kesyukuran' });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var p = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (isSpam(p)) return jsonOut({ ok: true });
    if (!String(p.nama || '').trim() || (p.status !== 'hadir' && p.status !== 'tidak')) {
      return jsonOut({ ok: false, error: 'invalid' });
    }
    lock.waitLock(10000);
    var ss = SpreadsheetApp.openById(SHEET_ID);
    var sheet = ss.getSheetByName(SHEET_RSVP) || setupSheet().getSheetByName(SHEET_RSVP);
    sheet.appendRow(buildRow(p, new Date()));
    return jsonOut({ ok: true });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (ignore) {}
  }
}

function setupSheet() {
  var ss = SpreadsheetApp.openById(SHEET_ID);
  var sheet = ss.getSheetByName(SHEET_RSVP) || ss.insertSheet(SHEET_RSVP, 0);
  sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold').setBackground('#e8efe3');
  sheet.setFrozenRows(1);
  sheet.getRange('A:A').setNumberFormat('dd/mm/yyyy hh:mm');

  var sum = ss.getSheetByName(SHEET_SUMMARY) || ss.insertSheet(SHEET_SUMMARY);
  sum.getRange('A1:B6').setValues([
    ['Ringkasan RSVP', ''],
    ['Jumlah respons', '=COUNTA(RSVP!B2:B)'],
    ['Keluarga hadir', '=COUNTIF(RSVP!D2:D,"Hadir")'],
    ['Tidak hadir', '=COUNTIF(RSVP!D2:D,"Tidak Hadir")'],
    ['Jumlah dewasa', '=SUM(RSVP!E2:E)'],
    ['Jumlah kanak-kanak', '=SUM(RSVP!F2:F)']
  ]);
  sum.getRange('A7:B7').setValues([['JUMLAH TETAMU', '=SUM(RSVP!G2:G)']]).setFontWeight('bold');
  sum.getRange('A1').setFontWeight('bold').setFontSize(14);
  return ss;
}
