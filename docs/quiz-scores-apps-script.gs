/**
 * GAHAR quiz scores — Apps Script web app
 * يستقبل نتيجة كل كويز في شيت «نتايج كويزات جهار» ويرجّع ملخص الترتيب.
 * النشر: Deploy > New deployment > Web app > Execute as: Me > Who has access: Anyone.
 * بعد النشر انسخ رابط /exec وحطه في data/scores-endpoint.json جوه التطبيق.
 */
var SHEET_ID = '1HVSTlCM62yF41FuoZfH58vPQvjQxrwXGojm9CD3iWIA';
var SHEET_NAME = 'النتايج';
var MAX_PER_NAME_PER_DAY = 5;   // أقصى عدد محاولات لنفس الاسم في نفس الفصل في اليوم
var MAX_NAME_LEN = 30;

var CHAPTERS = {
  "HALL": {
    "t": "الكويز المجمع — كل فصول المستشفى (٦٠ سؤال)",
    "n": 60,
    "s": "hospital"
  },
  "GSR": {
    "t": "أهداف السلامة العامة (GSR)",
    "n": 20,
    "s": "hospital"
  },
  "H-APC": {
    "t": "شروط الاعتماد ومتطلباته (APC)",
    "n": 12,
    "s": "hospital"
  },
  "H-PCC": {
    "t": "ثقافة محورية المريض (PCC)",
    "n": 20,
    "s": "hospital"
  },
  "H-ACT": {
    "t": "الوصول واستمرارية الرعاية (ACT)",
    "n": 20,
    "s": "hospital"
  },
  "H-ICD": {
    "t": "الرعاية الإكلينيكية والتشخيصية (ICD)",
    "n": 20,
    "s": "hospital"
  },
  "H-CSS": {
    "t": "الخدمات التخصصية والحرجة (CSS)",
    "n": 20,
    "s": "hospital"
  },
  "H-DAS": {
    "t": "خدمات التشخيص والمساندة (DAS)",
    "n": 20,
    "s": "hospital"
  },
  "H-SAS": {
    "t": "الجراحة والتخدير (SAS)",
    "n": 20,
    "s": "hospital"
  },
  "H-MMS": {
    "t": "إدارة الأدوية (MMS)",
    "n": 20,
    "s": "hospital"
  },
  "H-EFS": {
    "t": "سلامة البيئة والمنشآت (EFS)",
    "n": 20,
    "s": "hospital"
  },
  "H-IPC": {
    "t": "مكافحة ومنع انتشار العدوى (IPC)",
    "n": 20,
    "s": "hospital"
  },
  "H-OGM": {
    "t": "الحوكمة والإدارة (OGM)",
    "n": 20,
    "s": "hospital"
  },
  "UALL": {
    "t": "الكويز المجمع — كل فصول الوحدات (٣٠ سؤال)",
    "n": 30,
    "s": "units"
  },
  "IPC": {
    "t": "مكافحة ومنع انتشار العدوى (IPC)",
    "n": 20,
    "s": "units"
  },
  "OGM": {
    "t": "الحوكمة والإدارة (OGM)",
    "n": 20,
    "s": "units"
  },
  "CAI": {
    "t": "التقييم والمشاركة المجتمعية (CAI)",
    "n": 20,
    "s": "units"
  },
  "WFM": {
    "t": "إدارة الموارد البشرية (WFM)",
    "n": 20,
    "s": "units"
  },
  "IMT": {
    "t": "إدارة المعلومات والتكنولوجيا (IMT)",
    "n": 20,
    "s": "units"
  },
  "QPI": {
    "t": "تحسين الجودة (QPI)",
    "n": 20,
    "s": "units"
  },
  "APC": {
    "t": "متطلبات وشروط الاعتماد (APC)",
    "n": 20,
    "s": "units"
  },
  "EFS": {
    "t": "سلامة البيئة والمنشآت (EFS)",
    "n": 20,
    "s": "units"
  },
  "ICD": {
    "t": "تقديم الرعاية المتكاملة (ICD)",
    "n": 20,
    "s": "units"
  },
  "MMS": {
    "t": "إدارة الأدوية وسلامتها (MMS)",
    "n": 20,
    "s": "units"
  },
  "PCC": {
    "t": "ثقافة محورية المريض (PCC)",
    "n": 20,
    "s": "units"
  },
  "SIP": {
    "t": "الإجراءات الجراحية والتداخلية (SIP)",
    "n": 20,
    "s": "units"
  }
};

function sheet_() {
  return SpreadsheetApp.openById(SHEET_ID).getSheetByName(SHEET_NAME);
}

function clean_(s) {
  return String(s == null ? '' : s).replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim();
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  try {
    var body = {};
    try { body = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (err) { return json_({ok:false, error:'bad_json'}); }

    var code = clean_(body.code).toUpperCase();
    var name = clean_(body.name).slice(0, MAX_NAME_LEN);
    var score = Number(body.score);
    var total = Number(body.total);

    var ch = CHAPTERS[code];
    if (!ch) return json_({ok:false, error:'unknown_chapter'});
    if (!name) return json_({ok:false, error:'no_name'});
    if (!isFinite(score) || Math.floor(score) !== score || score < 0) return json_({ok:false, error:'bad_score'});
    if (!isFinite(total) || Math.floor(total) !== total || total < 1) return json_({ok:false, error:'bad_total'});
    if (total !== ch.n) return json_({ok:false, error:'total_mismatch', expected: ch.n});
    if (score > total) return json_({ok:false, error:'score_above_total'});

    var sh = sheet_();
    var now = new Date();
    var dayKey = Utilities.formatDate(now, 'Africa/Cairo', 'yyyy-MM-dd');

    // حد المحاولات: نفس الاسم + نفس الفصل في نفس اليوم
    var last = sh.getLastRow();
    var attempts = 0;
    if (last > 1) {
      var rows = sh.getRange(2, 1, last - 1, 6).getValues();
      for (var i = 0; i < rows.length; i++) {
        var d = rows[i][0];
        var dk = (d instanceof Date) ? Utilities.formatDate(d, 'Africa/Cairo', 'yyyy-MM-dd') : String(d).slice(0, 10);
        if (dk === dayKey && String(rows[i][2]).toUpperCase() === code && clean_(rows[i][3]) === name) attempts++;
      }
    }
    if (attempts >= MAX_PER_NAME_PER_DAY) return json_({ok:false, error:'too_many_attempts'});

    sh.appendRow([now, ch.t, code, name, score, total]);
    return json_({ok:true, saved:true});
  } catch (err) {
    return json_({ok:false, error:'server_error'});
  }
}

function doGet(e) {
  try {
    var sh = sheet_();
    var last = sh.getLastRow();
    var out = {};
    if (last > 1) {
      var rows = sh.getRange(2, 1, last - 1, 6).getValues();
      for (var i = 0; i < rows.length; i++) {
        var code = String(rows[i][2]).toUpperCase();
        var name = clean_(rows[i][3]);
        var score = Number(rows[i][4]);
        var total = Number(rows[i][5]);
        if (!CHAPTERS[code] || !name || !isFinite(score)) continue;
        var o = out[code] || (out[code] = {count:0, sum:0, top:[], total:total});
        o.count++;
        o.sum += score;
        o.top.push({name:name, score:score});
      }
    }
    var list = [];
    for (var k in out) {
      var o = out[k];
      o.top.sort(function(a, b) { return b.score - a.score; });
      var seen = {}, top = [];
      for (var j = 0; j < o.top.length && top.length < 3; j++) {
        if (seen[o.top[j].name]) continue;
        seen[o.top[j].name] = 1;
        top.push(o.top[j]);
      }
      list.push({code:k, title:CHAPTERS[k].t, n:o.total, count:o.count,
                 avg:Math.round(o.sum / o.count * 10) / 10, top:top});
    }
    list.sort(function(a, b) { return b.count - a.count; });
    return json_({ok:true, updated: new Date().toISOString(), chapters:list});
  } catch (err) {
    return json_({ok:false, error:'server_error'});
  }
}
