/* טופס המועמדות של קלאוד. החוזה מול השרת: SPEC.md, סעיף "חוזה בין הטופס לשרת". */
(function () {
  'use strict';
  var form = document.getElementById('jobForm');
  if (!form) return;
  var $ = function (id) { return document.getElementById(id); };
  var MSG = JSON.parse(form.getAttribute('data-msgs'));
  var MAX = 8 * 1024 * 1024;
  var MIME = {
    pdf: 'application/pdf',
    doc: 'application/msword',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  };
  var fields = ['name', 'phone', 'email', 'about'].map(function (n) { return $('f-' + n); });
  var input = $('f-cv'), pick = $('cvPick'), chosen = $('cvChosen'), btn = $('jobSubmit'), btnText = btn.firstElementChild;
  var fail = $('jobFail'), ok = $('jobOk');
  var idle = btnText.textContent, file = null, busy = false, sid = '';

  /* מקור תנועה, אותו היגיון כמו בטופס של space-rental: UTM של הנחיתה, אחרת מפנה, אחרת ישיר. נקרא לפני ש-clean-url מנקה את הכתובת */
  var src = (function () {
    try {
      var q = new URLSearchParams(location.search), get = function (k) { return (q.get(k) || '').trim(); };
      var host = '', path = '', now = '';
      try { if (document.referrer) { var r = new URL(document.referrer); host = r.hostname.toLowerCase(); path = r.pathname; } } catch (_) {}
      var own = !!host && (host === location.hostname || /(^|\.)sol-therapy\.com$/.test(host));
      if (get('utm_source')) now = get('utm_source') + '/' + (get('utm_medium') || '(not set)');
      else if (get('gclid')) now = 'google/cpc';
      else if (host && !own && !/(^|\.)eventer\.co\.il$/.test(host)) {
        var se = host.match(/(^|\.)(google|bing|yahoo|duckduckgo|yandex|baidu|ecosia)\./);
        now = se ? se[2] + '/organic' : host.replace(/^(www|m|l|lm|mobile)\./, '') + '/referral';
      } else if (!host) now = '(direct)/(none)';
      var ss = '', ls = null, attr = {};
      try { ss = sessionStorage.getItem('solSrc') || ''; } catch (_) {}
      try { ls = JSON.parse(localStorage.getItem('solSrc') || 'null'); if (!ls || !ls.v || !(Date.now() - ls.t < 2592e6)) ls = null; } catch (_) { ls = null; }
      try { attr = JSON.parse(sessionStorage.getItem('solAttr') || '{}') || {}; } catch (_) {}
      var direct = '(direct)/(none)';
      var first = (ss && ss !== direct) ? ss : (now && now !== direct) ? now : (ls ? ls.v : (ss || now || direct));
      var camp = get('utm_campaign') || attr.utm_campaign || '';
      return (first + (camp ? ' | ' + camp : '') + (own && path ? ' | from ' + path : '')).slice(0, 200);
    } catch (_) { return ''; }
  })();

  /* ---------- שגיאות: צמודות לשדה, מחוברות אליו, ומיקוד בשדה הראשון ---------- */
  function setError(el, text) {
    var name = el.id.slice(2), box = $('e-' + name);
    box.textContent = text || '';
    box.hidden = !text;
    if (text) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
    if (el === input) $('cvField').classList.toggle('is-bad', !!text);
  }
  // כשאין נוסח מאושר לשדה (data-msg) מוצגת הודעת הדפדפן, כמו בשאר הטפסים באתר
  function check(el) {
    if (!el.value.trim()) el.value = '';
    setError(el, el.validity.valid ? '' : (el.getAttribute('data-msg') || el.validationMessage));
    return el.validity.valid;
  }
  fields.forEach(function (el) {
    el.addEventListener('input', function () { if (el.getAttribute('aria-invalid') && el.validity.valid) setError(el, ''); });
  });

  /* ---------- הקובץ ---------- */
  function ext(f) { return ((f.name || '').toLowerCase().match(/\.([a-z]+)$/) || [])[1] || ''; }
  function fileProblem(f) {
    if (!Object.prototype.hasOwnProperty.call(MIME, ext(f)) || !f.size) return MSG.type;
    if (f.size > MAX) return MSG.size;
    return '';
  }
  function setFile(f, refocus) {
    file = f;
    sid = '';
    if (!f) input.value = '';
    $('cvName').textContent = f ? f.name : '';
    pick.hidden = !!f;
    chosen.hidden = !f;
    if (refocus) (f ? $('cvRemove') : input).focus();
  }
  // הבורר נפתח ונסגר; ההכרזה על שגיאה באה מהמיקוד שנשאר בשדה הקובץ ומהאזור החי
  $('e-cv').setAttribute('aria-live', 'assertive');
  function take(f, refocus) {
    if (!f) return;
    var bad = fileProblem(f);
    setFile(bad ? null : f, refocus);
    setError(input, bad);
  }
  input.addEventListener('change', function () { take(input.files && input.files[0], true); });
  $('cvRemove').addEventListener('click', function () { setFile(null, true); });

  /* גרירה: כל שטח הטופס קולט קובץ. קובץ שנשמט מחוץ לטופס לא מחליף את העמוד */
  function hasFiles(e) { return !!e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], 'Files') > -1; }
  document.addEventListener('dragover', function (e) {
    if (!hasFiles(e)) return;
    e.preventDefault();
    var over = form.contains(e.target) && !busy;
    form.classList.toggle('is-over', over);
    e.dataTransfer.dropEffect = over ? 'copy' : 'none';
  });
  document.addEventListener('dragleave', function (e) { if (!e.relatedTarget) form.classList.remove('is-over'); });
  document.addEventListener('drop', function (e) {
    if (!hasFiles(e)) return;
    e.preventDefault();
    form.classList.remove('is-over');
    if (form.contains(e.target) && !busy) take(e.dataTransfer.files[0], false);
  });

  /* ---------- שליחה ---------- */
  // מזהה הגשה: ניסיון חוזר של אותו תוכן נושא אותו מזהה והשרת לא שומר פעמיים. כל שינוי בטופס = הגשה חדשה
  form.addEventListener('input', function () { sid = ''; });
  function newId() {
    var b = new Uint8Array(16); crypto.getRandomValues(b);
    return Array.prototype.map.call(b, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
  }
  function base64(f) {
    return new Promise(function (res, rej) {
      var r = new FileReader();
      r.onload = function () { res(String(r.result).split(',')[1] || ''); };
      r.onerror = function () { rej(r.error); };
      r.readAsDataURL(f);
    });
  }
  function setBusy(on) {
    busy = on;
    btnText.textContent = on ? MSG.sending : idle;
    if (on) btn.setAttribute('aria-disabled', 'true'); else btn.removeAttribute('aria-disabled');   // לא disabled: המיקוד נשאר על הכפתור
  }
  function post(body) {
    var ctl = new AbortController(), timer = setTimeout(function () { ctl.abort(); }, +form.getAttribute('data-timeout'));
    return fetch(form.getAttribute('data-endpoint'), {
      method: 'POST', redirect: 'follow', signal: ctl.signal,
      headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body)
    }).then(function (r) { return r.json(); }).finally(function () { clearTimeout(timer); });
  }
  function failed(code) {
    setBusy(false);
    if (code === 'type' || code === 'size') {   // השרת פסל את הקובץ: ההודעה ליד הקובץ, והמועמד/ת בוחר/ת אחר
      setFile(null, true);
      setError(input, MSG[code]);
      return;
    }
    fail.hidden = false;
    fail.scrollIntoView({ block: 'nearest' });
  }
  function done() {
    setBusy(false);
    $('applyBox').hidden = true;
    ok.hidden = false;
    ok.focus({ preventScroll: true });
    $('apply').scrollIntoView({ block: 'start' });
    form.reset();
    setFile(null, false);
    if (typeof window.gtag === 'function') window.gtag('event', 'job_apply', { job: form.getAttribute('data-job'), page_path: location.pathname });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (busy) return;
    fail.hidden = true;
    var bad = fields.filter(function (el) { return !check(el); });
    if (!file) {
      // הודעת סוג או גודל שכבר מוצגת נשארת; היא מדויקת יותר מ"חסר"
      if ($('e-cv').hidden) setError(input, MSG.cv);
      bad.push(input);
    }
    if (bad.length) { bad[0].focus(); return; }
    setBusy(true);
    var f = file;
    sid = sid || newId();
    base64(f).then(function (data) {
      return post({
        v: 1, sid: sid, job: form.getAttribute('data-job'),
        name: $('f-name').value.trim(), phone: $('f-phone').value.trim(), email: $('f-email').value.trim(), about: $('f-about').value.trim(),
        page: location.pathname, src: src, hp: $('f-hp').value, t: Math.round(performance.now()),
        file: { name: f.name, type: MIME[ext(f)], size: f.size, data: data }
      });
    }).then(function (r) { if (r && r.ok === true) done(); else failed(r && r.code); }, function () { failed(''); });
  });
})();
