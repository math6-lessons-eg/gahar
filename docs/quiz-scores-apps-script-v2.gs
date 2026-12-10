/**
 * GAHAR quiz scores — Apps Script web app (server-side grading)
 *
 * الوظيفة:
 *  - POST: يستقبل {name, code, answers[]} فقط. الدرجة بتتحسب هنا من ملف الكويز
 *    اللي على الموقع، مش بتتبعت جاهزة من المتصفح. الرد محايد: {ok:true} أو كود خطأ،
 *    من غير أي أسماء ولا درجات.
 *  - GET: أرقام مجمعة بس لكل فصل (متوسط + عدد محاولات + متوسط كل محور). مفيش أسماء ولا ترتيب أفرادي.
 *  - v2: أعمدة المحاور (محور 1..9) بتتكتب تلقائياً للكويزات اللي فيها axes، والـGET بيرجع متوسط كل محور.
 *  - الأسماء والدرجات التفصيلية موجودة في الشيت نفسه، والشيت Restricted على صاحبه.
 *
 * النشر: Deploy > New deployment > Web app
 *        Execute as: Me   |   Who has access: Anyone
 * بعد النشر انسخ رابط /exec وحطه في data/scores-endpoint.json جوه التطبيق.
 */
var SHEET_ID = '1HVSTlCM62yF41FuoZfH58vPQvjQxrwXGojm9CD3iWIA';
var SHEET_NAME = 'النتايج';
var SITE = 'https://math6-lessons-eg.github.io/gahar/';
var MAX_PER_NAME_PER_DAY = 5;   // أقصى عدد محاولات لنفس الاسم في نفس الفصل في اليوم
var MAX_NAME_LEN = 30;

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function clean_(s) {
  return String(s == null ? '' : s).replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim();
}

var AXIS_COLS = 9;   // أقصى عدد محاور (الكويز التشخيصي 9) — الأعمدة الزيادة تفضل فاضية

function sheet_() {
  var ss = SpreadsheetApp.openById(SHEET_ID);
  var sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(headerRow_());
  } else if (sh.getLastColumn() < 6 + AXIS_COLS) {
    // ترقية الشيت القديم: نضيف أعمدة المحاور مرة واحدة بس
    var hr = headerRow_();
    sh.getRange(1, 1, 1, hr.length).setValues([hr]);
  }
  return sh;
}

function headerRow_() {
  var h = ['التاريخ', 'الفصل', 'الكود', 'الاسم', 'الدرجة', 'من كام'];
  for (var i = 1; i <= AXIS_COLS; i++) h.push('محور ' + i);
  return h;
}

function fetchJson_(path) {
  var cache = CacheService.getScriptCache();
  var key = 'g' + Utilities.base64Encode(path).replace(/[^A-Za-z0-9]/g, '').slice(0, 40);
  var raw = cache.get(key);
  if (!raw) {
    var res = UrlFetchApp.fetch(SITE + path + '?t=' + Date.now(), { muteHttpExceptions: true });
    if (res.getResponseCode() !== 200) throw new Error('fetch_failed');
    raw = res.getContentText();
    try { cache.put(key, raw, 300); } catch (e) {}
  }
  return JSON.parse(raw);
}

// الفصل بالكود من quiz/index.json (نفس مصدر التطبيق)
function chapter_(code) {
  var idx = fetchJson_('quiz/index.json');
  var secs = (idx && idx.sections) || [];
  for (var i = 0; i < secs.length; i++) {
    var chs = secs[i].chapters || [];
    for (var j = 0; j < chs.length; j++) {
      if (String(chs[j].code).toUpperCase() === code) return chs[j];
    }
  }
  return null;
}

function doPost(e) {
  try {
    var body = {};
    try { body = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (err) { return json_({ ok: false, error: 'bad_request' }); }

    var code = clean_(body.code).toUpperCase();
    var name = clean_(body.name).slice(0, MAX_NAME_LEN);
    var answers = body.answers;

    if (!name) return json_({ ok: false, error: 'no_name' });
    var ch = chapter_(code);
    if (!ch) return json_({ ok: false, error: 'bad_request' });

    var quiz = fetchJson_(ch.file);
    var qs = (quiz && quiz.questions) || [];
    if (!qs.length) return json_({ ok: false, error: 'server_error' });
    if (!answers || typeof answers.length !== 'number' || answers.length !== qs.length) {
      return json_({ ok: false, error: 'bad_request' });
    }

    // تصحيح على السيرفر
    var score = 0;
    for (var i = 0; i < qs.length; i++) {
      var a = Number(answers[i]);
      var opts = qs[i].opts || [];
      if (!isFinite(a) || Math.floor(a) !== a || a < 0 || a >= opts.length) return json_({ ok: false, error: 'bad_request' });
      if (a === Number(qs[i].a)) score++;
    }

    // نسب المحاور (لو الكويز تشخيصي)
    var axes = (quiz && quiz.axes) || [];
    var axisCells = [];
    for (var x = 0; x < AXIS_COLS; x++) {
      if (x >= axes.length) { axisCells.push(''); continue; }
      var axId = String(axes[x].id);
      var tot = 0, ok = 0;
      for (var k = 0; k < qs.length; k++) {
        if (String(qs[k].axis || '') === axId) {
          tot++;
          if (Number(answers[k]) === Number(qs[k].a)) ok++;
        }
      }
      axisCells.push(tot ? Math.round(ok / tot * 100) + '% (' + ok + '/' + tot + ')' : '');
    }

    var lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      var sh = sheet_();
      var now = new Date();
      var dayKey = Utilities.formatDate(now, 'Africa/Cairo', 'yyyy-MM-dd');

      var last = sh.getLastRow();
      var attempts = 0;
      if (last > 1) {
        var rows = sh.getRange(2, 1, last - 1, 6).getValues();
        for (var r = 0; r < rows.length; r++) {
          var d = rows[r][0];
          var dk = (d instanceof Date) ? Utilities.formatDate(d, 'Africa/Cairo', 'yyyy-MM-dd') : String(d).slice(0, 10);
          if (dk === dayKey && String(rows[r][2]).toUpperCase() === code && clean_(rows[r][3]) === name) attempts++;
        }
      }
      if (attempts >= MAX_PER_NAME_PER_DAY) return json_({ ok: false, error: 'too_many_attempts' });

      sh.appendRow([now, ch.title || code, code, name, score, qs.length].concat(axisCells));
    } finally {
      lock.releaseLock();
    }

    // رد محايد: مفيش اسم ولا درجة ولا ترتيب
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: 'server_error' });
  }
}

function doGet(e) {
  try {
    var sh = sheet_();
    var last = sh.getLastRow();
    var acc = {};
    if (last > 1) {
      var rows = sh.getRange(2, 1, last - 1, 6 + AXIS_COLS).getValues();
      for (var i = 0; i < rows.length; i++) {
        var code = String(rows[i][2]).toUpperCase();
        var score = Number(rows[i][4]);
        var total = Number(rows[i][5]);
        if (!code || !isFinite(score) || !isFinite(total) || total < 1) continue;
        var o = acc[code] || (acc[code] = { count: 0, sum: 0, n: total, title: clean_(rows[i][1]), axes: [] });
        o.count++;
        o.sum += score;
        for (var x = 0; x < AXIS_COLS; x++) {
          var cell = String(rows[i][6 + x] == null ? '' : rows[i][6 + x]);
          var m = cell.match(/^(\d+)%/);
          if (!m) continue;
          if (!o.axes[x]) o.axes[x] = { count: 0, sum: 0 };
          o.axes[x].count++;
          o.axes[x].sum += Number(m[1]);
        }
      }
    }
    var list = [];
    for (var k in acc) {
      var o = acc[k];
      var axAvg = [];
      for (var x2 = 0; x2 < (o.axes || []).length; x2++) {
        var ax = o.axes[x2];
        axAvg.push(ax && ax.count ? Math.round(ax.sum / ax.count) : null);
      }
      list.push({
        code: k,
        title: o.title,
        n: o.n,
        count: o.count,
        avg: Math.round(o.sum / o.count * 10) / 10,
        axes: axAvg
      });
    }
    list.sort(function (a, b) { return b.count - a.count; });
    return json_({ ok: true, updated: new Date().toISOString(), chapters: list });
  } catch (err) {
    return json_({ ok: false, error: 'server_error' });
  }
}
