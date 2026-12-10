/* رأيك يهمنا — visitor feedback on every page.
   Three moods + optional message. Votes and messages go to the Rahhal feedback
   server (Google Apps Script + Google Sheet, see server/feedback.gs); the
   statistics and the messages the team approves come back from it.
   The visitor's own message stays pinned for them on this device.
   Until feedbackUrl is set in rh-config.js the widget still works on the device; nothing is sent. */
(function () {
  'use strict';
  var FB_URL = ((window.RH_CONFIG || {}).feedbackUrl || '').trim(); // set in rh-config.js
  if (FB_URL && !/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(FB_URL)) FB_URL = '';

  var MOODS = [
    { k: 'love', e: '😍' },
    { k: 'ok', e: '🙂' },
    { k: 'meh', e: '😕' }
  ];
  var T = {
    ar: { titleHome: 'كيف كانت جولتك مع رحّال؟', kick: 'رأيك يهمنا', title: 'كيف كانت جولتك في {p}؟', love: 'مستمتع', ok: 'راضٍ', meh: 'غير راضٍ',
      ph: 'شاركنا رأيك أو اقتراحك… (اختياري)', name: 'اسمك (اختياري)', send: 'أرسل رأيك', sending: 'جارٍ الإرسال…',
      thanks: 'شكرًا لك! وصل رأيك إلى فريق رحّال', pinned: 'رسالتك المثبّتة', you: 'أنت', edit: 'تعديل رأيك',
      votes: '{n} تقييم', stats: 'آراء الزوار', said: 'قالوا عن رحّال', anon: 'زائر رحّال', offline: 'حُفظ رأيك على جهازك',
      err: 'تعذّر الإرسال، حاول مرة أخرى', pick: 'اختر شعورك أولًا', home: 'رحّال' },
    en: { titleHome: 'How was your journey with Rahhal?', kick: 'Your opinion matters', title: 'How was your visit to {p}?', love: 'Loved it', ok: 'Satisfied', meh: 'Not satisfied',
      ph: 'Share your thoughts or a suggestion… (optional)', name: 'Your name (optional)', send: 'Send feedback', sending: 'Sending…',
      thanks: 'Thank you! Your feedback reached the Rahhal team', pinned: 'Your pinned message', you: 'You', edit: 'Edit your feedback',
      votes: '{n} ratings', stats: 'Visitor ratings', said: 'What visitors say', anon: 'Rahhal visitor', offline: 'Saved on your device',
      err: 'Could not send, please try again', pick: 'Pick a mood first', home: 'Rahhal' },
    fr: { titleHome: 'Comment s’est passé votre voyage avec Rahhal ?', kick: 'Votre avis compte', title: 'Comment s’est passée votre visite de {p} ?', love: 'Ravi', ok: 'Satisfait', meh: 'Pas satisfait',
      ph: 'Partagez votre avis ou une suggestion… (facultatif)', name: 'Votre nom (facultatif)', send: 'Envoyer', sending: 'Envoi…',
      thanks: 'Merci ! Votre avis est arrivé à l’équipe Rahhal', pinned: 'Votre message épinglé', you: 'Vous', edit: 'Modifier votre avis',
      votes: '{n} avis', stats: 'Avis des visiteurs', said: 'Ils parlent de Rahhal', anon: 'Visiteur Rahhal', offline: 'Enregistré sur votre appareil',
      err: 'Échec de l’envoi, réessayez', pick: 'Choisissez d’abord une humeur', home: 'Rahhal' }
  };

  var NAMES = {"abu-arish": "أبو عريش", "ahad": "أحد المسارحة", "aridhah": "العارضة", "aydabi": "العيدابي", "baish": "بيش", "damad": "ضمد", "darb": "الدرب", "dayer": "الدائر بني مالك", "farasan": "فرسان", "fayfa": "فيفاء", "harth": "الحرث", "harub": "هروب", "jazan": "جازان المدينة", "mangrove-jazan": "واجهة المانجروف", "qandal": "غابات القندل", "rayth": "الريث ووادي لجب", "sabya": "صبيا", "samtah": "صامطة", "saurus": "قرية سعورس", "tuwal": "الطوال", "wadi-qura": "وادي قرى"};
  function pname(k) { return lang() === 'ar' && NAMES[k] ? NAMES[k] : k.replace(/(^|-)([a-z])/g, function (_, d, c) { return (d ? ' ' : '') + c.toUpperCase(); }); }
  function lang() { var l = (document.documentElement.lang || 'ar').slice(0, 2); return T[l] ? l : 'ar'; }
  function t(k, v) { var s = T[lang()][k] || T.ar[k]; for (var x in v) s = s.replace('{' + x + '}', v[x]); return s; }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }

  var PAGE = (location.pathname.split('/').pop() || 'index.html').replace(/\.html?$/, '') || 'index';
  if (!/^[a-z0-9-]{1,40}$/.test(PAGE)) PAGE = 'index';
  var KEY = 'rh-fb-' + PAGE;
  var vid = store('rh-vid'); if (!vid) { vid = Math.random().toString(36).slice(2) + Date.now().toString(36); store('rh-vid', vid); }

  function place() {
    if (PAGE === 'index') return t('home');
    var h = document.querySelector('header h1');
    var s = h ? h.textContent : document.title;
    return s.split(/[…—·|]/)[0].trim() || t('home');
  }

  function jsonp(params, done) {
    if (!FB_URL) { done(null); return; }
    var cb = 'rhfb' + Date.now() + Math.floor(Math.random() * 1e4), s = el('script'), fin = false;
    var timer = setTimeout(function () { end(null); }, 12000);
    function end(r) { if (fin) return; fin = true; clearTimeout(timer); try { delete window[cb]; } catch (e) { window[cb] = undefined; } if (s.parentNode) s.parentNode.removeChild(s); done(r); }
    window[cb] = function (r) { end(r); };
    var q = []; params.cb = cb; for (var k in params) q.push(encodeURIComponent(k) + '=' + encodeURIComponent(params[k]));
    s.src = FB_URL + '?' + q.join('&'); s.async = true; s.onerror = function () { end(null); };
    document.head.appendChild(s);
  }

  function build() {
    var host = document.querySelector('main') || document.body;
    var sec = el('section', 'rhf'); sec.id = 'feedback'; sec.setAttribute('aria-labelledby', 'rhf-title');
    var card = el('div', 'rhf-card');
    var kick = el('span', 'rhf-kick');
    var h = el('h2', 'rhf-title'); h.id = 'rhf-title';
    var moods = el('div', 'rhf-moods'); moods.setAttribute('role', 'radiogroup');
    var btns = MOODS.map(function (m) {
      var b = el('button', 'rhf-mood'); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', 'false'); b.dataset.k = m.k;
      var e = el('span', 'rhf-emo', m.e); e.setAttribute('aria-hidden', 'true');
      var l = el('span', 'rhf-lab'); b.appendChild(e); b.appendChild(l); moods.appendChild(b); return b;
    });
    var form = el('form', 'rhf-form'); form.hidden = true; form.noValidate = true;
    var ta = el('textarea', 'rhf-ta'); ta.maxLength = 500; ta.rows = 3;
    var row = el('div', 'rhf-row');
    var nm = el('input', 'rhf-name'); nm.type = 'text'; nm.maxLength = 40; nm.autocomplete = 'name';
    var send = el('button', 'rhf-send'); send.type = 'submit';
    row.appendChild(nm); row.appendChild(send); form.appendChild(ta); form.appendChild(row);
    var note = el('p', 'rhf-note'); note.setAttribute('role', 'status'); note.setAttribute('aria-live', 'polite');
    var pin = el('div', 'rhf-pin'); pin.hidden = true;
    var stats = el('div', 'rhf-stats'); stats.hidden = true;
    var wall = el('div', 'rhf-wall'); wall.hidden = true;
    [kick, h, moods, form, note, pin, stats].forEach(function (x) { card.appendChild(x); });
    sec.appendChild(card); sec.appendChild(wall); host.appendChild(sec);

    var chosen = null, lastStats = null;
    function select(k) {
      chosen = k;
      btns.forEach(function (b) { var on = b.dataset.k === k; b.classList.toggle('on', on); b.setAttribute('aria-checked', on ? 'true' : 'false'); });
      sec.classList.add('has-mood'); form.hidden = false; note.textContent = '';
    }
    btns.forEach(function (b) {
      b.addEventListener('click', function () { select(b.dataset.k); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); ta.focus({ preventScroll: true }); });
    });

    function paintPin() {
      var mine = store(KEY);
      pin.textContent = ''; pin.hidden = !mine;
      if (!mine) return;
      var mood = MOODS.filter(function (m) { return m.k === mine.r; })[0] || MOODS[1];
      var top = el('div', 'rhf-pin-top');
      top.appendChild(el('span', 'rhf-pin-badge', '📌 ' + t('pinned')));
      var ed = el('button', 'rhf-pin-edit', t('edit')); ed.type = 'button';
      ed.onclick = function () { select(mine.r); ta.value = mine.c || ''; nm.value = mine.n || ''; ta.focus(); };
      top.appendChild(ed); pin.appendChild(top);
      var body = el('div', 'rhf-pin-body');
      body.appendChild(el('span', 'rhf-pin-emo', mood.e));
      var txt = el('div', 'rhf-pin-txt');
      txt.appendChild(el('b', null, (mine.n || t('you')) + ' · ' + t(mood.k)));
      if (mine.c) txt.appendChild(el('p', null, mine.c));
      txt.appendChild(el('time', null, new Date(mine.d).toLocaleDateString(lang() === 'ar' ? 'ar-SA' : lang())));
      body.appendChild(txt); pin.appendChild(body);
    }

    function paintStats(r) {
      lastStats = r || lastStats; r = lastStats;
      if (!r || !r.ok) { stats.hidden = true; wall.hidden = true; return; }
      var c = r.counts || {}, n = (c.love || 0) + (c.ok || 0) + (c.meh || 0);
      stats.textContent = ''; stats.hidden = !n;
      if (n) {
        var head = el('div', 'rhf-stats-head'); head.appendChild(el('b', null, t('stats'))); head.appendChild(el('span', null, t('votes', { n: n.toLocaleString('en-US') })));
        stats.appendChild(head);
        MOODS.forEach(function (m) {
          var pct = Math.round((c[m.k] || 0) * 100 / n);
          var line = el('div', 'rhf-bar'); line.appendChild(el('span', 'rhf-bar-emo', m.e));
          line.appendChild(el('span', 'rhf-bar-lab', t(m.k)));
          var track = el('span', 'rhf-bar-track'), fill = el('i'); track.appendChild(fill); line.appendChild(track);
          line.appendChild(el('span', 'rhf-bar-pct', pct + '%')); stats.appendChild(line);
          requestAnimationFrame(function () { requestAnimationFrame(function () { fill.style.width = pct + '%'; }); });
        });
      }
      var list = (r.pinned || []).slice(0, 6);
      wall.textContent = ''; wall.hidden = !list.length;
      if (list.length) {
        wall.appendChild(el('h3', 'rhf-wall-title', t('said')));
        var grid = el('div', 'rhf-wall-grid');
        list.forEach(function (m) {
          var mood = MOODS.filter(function (x) { return x.k === m.r; })[0] || MOODS[1];
          var q = el('figure', 'rhf-quote');
          q.appendChild(el('span', 'rhf-quote-emo', mood.e));
          q.appendChild(el('blockquote', null, m.c));
          q.appendChild(el('figcaption', null, (m.n || t('anon')) + (m.p && m.p !== PAGE ? ' · ' + pname(m.p) : '')));
          grid.appendChild(q);
        });
        wall.appendChild(grid);
      }
    }

    function paint() {
      kick.textContent = t('kick'); h.textContent = PAGE === 'index' ? t('titleHome') : t('title', { p: place() });
      btns.forEach(function (b) { b.querySelector('.rhf-lab').textContent = t(b.dataset.k); b.setAttribute('aria-label', t(b.dataset.k)); });
      moods.setAttribute('aria-label', t('kick'));
      ta.placeholder = t('ph'); ta.setAttribute('aria-label', t('ph'));
      nm.placeholder = t('name'); nm.setAttribute('aria-label', t('name'));
      if (!send.disabled) send.textContent = t('send');
      paintPin(); paintStats();
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!chosen) { note.textContent = t('pick'); return; }
      var rec = { r: chosen, c: ta.value.trim().slice(0, 500), n: nm.value.trim().slice(0, 40), d: Date.now() };
      send.disabled = true; send.textContent = t('sending');
      jsonp({ a: 'fb', page: PAGE, r: rec.r, c: rec.c, n: rec.n, l: lang(), v: vid }, function (res) {
        send.disabled = false; send.textContent = t('send');
        if (FB_URL && !(res && res.ok)) { note.textContent = t('err'); return; }
        store(KEY, rec);
        form.hidden = true; sec.classList.remove('has-mood'); sec.classList.add('sent');
        note.textContent = FB_URL ? t('thanks') : t('offline');
        paintPin(); if (res && res.stats) paintStats(res.stats);
        pin.classList.remove('in'); void pin.offsetWidth; pin.classList.add('in');
      });
    });

    paint();
    try { new MutationObserver(function () { setTimeout(paint, 0); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] }); } catch (e) {}

    var loaded = false;
    function loadStats() { if (loaded) return; loaded = true; jsonp({ a: 'stats', page: PAGE }, function (r) { if (r) paintStats(r); }); }
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) { if (es.some(function (x) { return x.isIntersecting; })) { io.disconnect(); loadStats(); } }, { rootMargin: '400px' });
      io.observe(sec);
    } else loadStats();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
