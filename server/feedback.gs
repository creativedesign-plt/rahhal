/**
 * خادم آراء رحّال — Rahhal feedback server (Google Apps Script).
 *
 * Saves each visitor's mood and message to a Google Sheet, and returns the
 * statistics plus the messages the team approved (column "معتمد").
 *
 * Setup (once):
 *  1. Open https://script.google.com → New project → paste this file.
 *  2. Run `setup` once and accept the permissions: it creates the
 *     "رحّال — آراء الزوار" spreadsheet and logs its link.
 *  3. Deploy → New deployment → Web app → Execute as: Me,
 *     Who has access: Anyone → Deploy. Copy the /exec link.
 *  4. Put that link in FB_URL at the top of rh-feedback.js.
 *
 * To show a message on the site: tick its "معتمد" box in the sheet.
 */

var HEAD = ['الوقت', 'الصفحة', 'الشعور', 'الرسالة', 'الاسم', 'اللغة', 'معتمد', 'معرّف الزائر'];
var MOODS = { love: 1, ok: 1, meh: 1 };

function setup() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('SHEET_ID');
  var ss = id ? SpreadsheetApp.openById(id) : SpreadsheetApp.create('رحّال — آراء الزوار');
  props.setProperty('SHEET_ID', ss.getId());
  var sh = ss.getSheets()[0];
  sh.setName('الآراء');
  sh.getRange(1, 1, 1, HEAD.length).setValues([HEAD]).setFontWeight('bold').setBackground('#14532d').setFontColor('#ffffff');
  sh.setFrozenRows(1);
  sh.setRightToLeft(true);
  sh.getRange('G2:G').setDataValidation(SpreadsheetApp.newDataValidation().requireCheckbox().build());
  Logger.log('Sheet: ' + ss.getUrl());
}

function sheet_() {
  return SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SHEET_ID')).getSheets()[0];
}

function doGet(e) {
  var p = (e && e.parameter) || {};
  var cb = String(p.cb || '').replace(/[^\w$]/g, '').slice(0, 64);
  var out;
  try {
    if (p.a === 'fb') out = save_(p);
    else if (p.a === 'stats') out = stats_(clean_(p.page, 40));
    else out = { ok: false, error: 'unknown action' };
  } catch (err) {
    out = { ok: false, error: 'server error' };
  }
  var body = cb ? cb + '(' + JSON.stringify(out) + ')' : JSON.stringify(out);
  return ContentService.createTextOutput(body)
    .setMimeType(cb ? ContentService.MimeType.JAVASCRIPT : ContentService.MimeType.JSON);
}

// Plain text only, no control characters, no spreadsheet formulas.
function clean_(s, max) {
  s = String(s || '').replace(/[\u0000-\u0008\u000B-\u001F\u007F‪-‮⁦-⁩]/g, '').trim().slice(0, max);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function save_(p) {
  var page = clean_(p.page, 40);
  var mood = String(p.r || '');
  if (!/^[a-z0-9-]{1,40}$/.test(page) || !MOODS[mood]) return { ok: false, error: 'bad input' };
  var visitor = clean_(p.v, 40) || 'anon';

  // Abuse guard: one message every 20 seconds and 30 a day per visitor.
  var cache = CacheService.getScriptCache();
  if (cache.get('t:' + visitor)) return { ok: false, error: 'slow down' };
  var day = 'd:' + visitor + ':' + new Date().toDateString();
  var n = Number(cache.get(day) || 0);
  if (n >= 30) return { ok: false, error: 'limit' };
  cache.put('t:' + visitor, '1', 20);
  cache.put(day, String(n + 1), 21600);

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    sheet_().appendRow([new Date(), page, mood, clean_(p.c, 500), clean_(p.n, 40), clean_(p.l, 5), false, visitor]);
  } finally {
    lock.releaseLock();
  }
  cache.remove('stats:' + page);
  return { ok: true, stats: stats_(page, true) };
}

function stats_(page, fresh) {
  var cache = CacheService.getScriptCache(), key = 'stats:' + page;
  if (!fresh) { var hit = cache.get(key); if (hit) return JSON.parse(hit); }
  var sh = sheet_(), last = sh.getLastRow();
  var rows = last > 1 ? sh.getRange(2, 1, last - 1, HEAD.length).getValues() : [];
  var counts = { love: 0, ok: 0, meh: 0 }, all = { love: 0, ok: 0, meh: 0 }, pinned = [];
  for (var i = rows.length - 1; i >= 0; i--) {
    var r = rows[i], pg = r[1], m = r[2];
    if (!MOODS[m]) continue;
    all[m]++;
    if (pg === page) counts[m]++;
    if (r[6] === true && r[3] && pinned.length < 6 && (pg === page || page === 'index')) {
      pinned.push({ p: pg, r: m, c: String(r[3]).replace(/^'/, ''), n: String(r[4]).replace(/^'/, '') });
    }
  }
  var out = { ok: true, counts: page === 'index' ? all : counts, total: all, pinned: pinned };
  cache.put(key, JSON.stringify(out), 60);
  return out;
}
