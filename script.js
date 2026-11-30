// זמני תפילות, סרטונים ותנועה. כל הנתונים מגיעים מהשדות הנסתרים בדף (data-edit), ולכן ניתנים לעריכה באזור הניהול.
// שורה של תפילה: שם | זמן | הערה.   הזמן: 6:15  או  שקיעה -25  או  קיץ 17:45, חורף שקיעה -15  או מילים
// שורה של סרטון: שם | קישור | אורך
// שורה של שיעור: יום | נושא | פירוט | היכן אוחזים | שעה.   השעה: 20:00  או  מנחה -45  או  ערבית -30 (בשבת)
(function () {
  const TZ = 'Asia/Jerusalem', LAT = 32.0167, LNG = 34.75;
  const $ = (s, r = document) => r.querySelector(s);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const pad = n => String(n).padStart(2, '0');
  const fmt = m => `${Math.floor(m / 60)}:${pad(m % 60)}`;

  // ---------- תאריך ושעון ישראל ----------
  function parts(d) {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d).map(x => [x.type, x.value]));
    return { y: +p.year, m: +p.month, d: +p.day, mins: +p.hour * 60 + +p.minute };
  }
  const noon = p => new Date(Date.UTC(p.y, p.m - 1, p.d, 10));
  const addDays = (d, n) => new Date(d.getTime() + n * 864e5);
  const offset = d => { const p = parts(d); const local = Date.UTC(p.y, p.m - 1, p.d) / 6e4 + p.mins; return Math.round(local - d.getTime() / 6e4); };
  const isSummer = d => offset(noon(parts(d))) === 180;
  const hebParts = d => Object.fromEntries(new Intl.DateTimeFormat('en-u-ca-hebrew', { timeZone: TZ, day: 'numeric', month: 'long', year: 'numeric' }).formatToParts(d).map(x => [x.type, x.value]));
  function gem(n) { // מספר לאותיות: 20 הופך לכ׳, 787 הופך לתשפ״ז
    let out = '';
    n %= 1000;
    for (const [v, c] of [[400, 'ת'], [300, 'ש'], [200, 'ר'], [100, 'ק'], [90, 'צ'], [80, 'פ'], [70, 'ע'], [60, 'ס'], [50, 'נ'], [40, 'מ'], [30, 'ל'], [20, 'כ'], [10, 'י'], [9, 'ט'], [8, 'ח'], [7, 'ז'], [6, 'ו'], [5, 'ה'], [4, 'ד'], [3, 'ג'], [2, 'ב'], [1, 'א']]) while (n >= v) { out += c; n -= v; }
    out = out.replace('יה', 'טו').replace('יו', 'טז');
    return out.length > 1 ? out.slice(0, -1) + '״' + out.slice(-1) : out + '׳';
  }
  const hebText = d => {
    const h = hebParts(d);
    const month = new Intl.DateTimeFormat('he-u-ca-hebrew', { timeZone: TZ, day: 'numeric', month: 'long' }).formatToParts(d).find(x => x.type === 'month').value.replace('סיוון', 'סיון').replace('חשוון', 'חשון');
    return `${gem(+h.day)} ב${month.replace(/^ב(?=[א-ת]{4,})/, '')} ${gem(+h.year)}`;
  };

  // ---------- שקיעה (גובה פני הים, נוסחת NOAA) ----------
  function sunset(d) {
    const p = parts(d), r = Math.PI / 180;
    const jd = Date.UTC(p.y, p.m - 1, p.d, 14) / 864e5 + 2440587.5, t = (jd - 2451545) / 36525;
    const L = (280.46646 + t * (36000.76983 + t * 0.0003032)) % 360, M = 357.52911 + t * 35999.05029, e = 0.016708634 - t * 0.000042037;
    const C = Math.sin(M * r) * 1.914602 + Math.sin(2 * M * r) * 0.019993 + Math.sin(3 * M * r) * 0.000289;
    const om = (125.04 - 1934.136 * t) * r;
    const lam = L + C - 0.00569 - 0.00478 * Math.sin(om);
    const eps = 23.4393 - 0.0130042 * t + 0.00256 * Math.cos(om);
    const dec = Math.asin(Math.sin(eps * r) * Math.sin(lam * r));
    const yy = Math.tan(eps / 2 * r) ** 2;
    const eq = 4 / r * (yy * Math.sin(2 * L * r) - 2 * e * Math.sin(M * r) + 4 * e * yy * Math.sin(M * r) * Math.cos(2 * L * r) - 0.5 * yy * yy * Math.sin(4 * L * r) - 1.25 * e * e * Math.sin(2 * M * r));
    const ha = Math.acos(Math.cos(90.833 * r) / (Math.cos(LAT * r) * Math.cos(dec)) - Math.tan(LAT * r) * Math.tan(dec)) / r;
    return Math.round(720 - 4 * LNG - eq + 4 * ha + offset(noon(p)));
  }

  // ---------- קריאת השורות ----------
  const src = key => { const n = document.querySelector(`#data-src [data-edit="${key}"]`); return n ? n.textContent : ''; };
  const rows = key => src(key).split('\n').map(l => l.trim()).filter(Boolean).map(l => l.split('|').map(s => s.trim()));
  const clock = s => { const m = /(\d{1,2}):(\d{2})/.exec(s || ''); return m ? +m[1] * 60 + +m[2] : null; };
  // ערך של עונה: שעה קבועה, שקיעה עם הפרש, או מילים (למשל "בין מנחה לערבית")
  function value(v) {
    const s = /שקיעה\s*([+\-−–]?)\s*(\d+)/.exec(v);
    if (s) return { sun: (/[-−–]/.test(s[1]) ? -1 : 1) * +s[2] };
    const c = clock(v);
    if (c != null) return { clock: c };
    return v.trim() ? { text: v.trim() } : null;
  }
  function prayer([name, rule = '', note = '']) {
    const p = { name, note, summer: null, winter: null };
    const segs = rule.split(',').map(x => x.trim()).filter(Boolean);
    segs.forEach(x => {
      const m = /^(קיץ|חורף)\s*[:\-]?\s+(.*)$/.exec(x);
      if (!m) p.summer = p.winter = value(x);
      else p[m[1] === 'קיץ' ? 'summer' : 'winter'] = value(m[2]);
    });
    return p;
  }
  const val = (p, d) => isSummer(d) ? p.summer : p.winter;   // שורה שיש לה רק עונה אחת לא מוצגת בעונה השנייה
  const minutes = (v, d) => !v ? null : v.sun != null ? sunset(d) + v.sun : v.clock != null ? v.clock : null;
  const at = (p, d) => minutes(val(p, d), d);
  const sunText = v => v.sun === 0 ? 'בשקיעה' : `${Math.abs(v.sun)} דק׳ ${v.sun < 0 ? 'לפני' : 'אחרי'} השקיעה`;

  // ---------- ימים מיוחדים ----------
  const HOL = [
    ['z.purim', 'פורים'], ['z.pesach', 'פסח'], ['z.chmpesach', 'חול המועד פסח'], ['z.shvii', 'שביעי של פסח'], ['z.shavuot', 'שבועות'], ['z.av', 'תשעה באב'],
    ['z.rh1', 'ראש השנה א׳'], ['z.rh2', 'ראש השנה ב׳'], ['z.kippur', 'יום כיפור'], ['z.sukkot', 'סוכות'], ['z.chmsukkot', 'חול המועד סוכות'], ['z.shmini', 'שמיני עצרת']];
  const weekday = d => noon(parts(d)).getUTCDay();
  function special(d) {
    const h = hebParts(d), n = +h.day, mo = h.month;
    const inn = (a, b) => n >= a && n <= b;
    if (mo === 'Nisan') { if (inn(14, 15)) return 'z.pesach'; if (inn(16, 19)) return 'z.chmpesach'; if (inn(20, 21)) return 'z.shvii'; }
    if (mo === 'Sivan' && inn(5, 6)) return 'z.shavuot';
    if (mo === 'Av') {
      const nidche = weekday(addDays(d, 9 - n)) === 6; // תשעה באב שחל בשבת נדחה
      if (nidche ? inn(9, 10) : inn(8, 9)) return 'z.av';
    }
    if (mo === 'Elul' && n === 29) return 'z.rh1';
    if (mo === 'Tishri') {
      if (n === 1) return 'z.rh1';
      if (n === 2) return 'z.rh2';
      if (inn(9, 10)) return 'z.kippur';
      if (inn(14, 15)) return 'z.sukkot';
      if (inn(16, 20)) return 'z.chmsukkot';
      if (inn(21, 22)) return 'z.shmini';
    }
    if ((mo === 'Adar' || mo === 'Adar II') && inn(13, 14)) return 'z.purim';
    return null;
  }
  const isSelichot = d => { const h = hebParts(d), n = +h.day; return (h.month === 'Elul' && n >= 2) || (h.month === 'Tishri' && n <= 9); };

  const isErev = n => /ליל שבת/.test(n);
  function daily(d) {
    const sp = special(d);
    if (sp) return { special: sp, list: [] };
    const wd = weekday(d);
    const chol = rows('z.weekday').map(prayer), shab = rows('z.shabbat').map(prayer);
    let list;
    if (wd === 6) list = shab.filter(p => !isErev(p.name)).concat(lessons().filter(isShabbat).map(l => ({ l, t: lessonTime(l, d) })).filter(x => x.t != null).map(x => ({ name: 'שיעור: ' + x.l.name, note: '', lesson: true, summer: { clock: x.t }, winter: { clock: x.t } })));
    else {
      list = chol.filter(p => !/סליחות/.test(p.name) || isSelichot(d));
      const mt = p => /שני/.test(p.note) && /חמישי/.test(p.note);
      const useMT = list.some(mt) && (wd === 1 || wd === 4);
      list = list.filter(p => (useMT && p.name === 'שחרית') ? mt(p) : !mt(p));
      if (wd === 5) list = list.filter(p => !/מנחה|ערבית/.test(p.name) && !val(p, d)?.text).concat(shab.filter(p => isErev(p.name)));
    }
    // שיעור של יום חול שצמוד לתפילה ("אחרי ערבית") מופיע בסוף הרשימה
    if (wd !== 6) lessons().filter(l => l.day === DAYS[wd] && l.rule && lessonTime(l, d) == null).forEach(l => list.push({ name: 'שיעור: ' + l.name, note: '', lesson: true, summer: { text: l.rule }, winter: { text: l.rule } }));
    // שורת מילים (כמו לימוד) נשארת צמודה לתפילה שלפניה
    let last = 0;
    const timed = list.filter(p => val(p, d)).map(p => {
      const v = val(p, d), m = minutes(v, d);
      if (m != null) last = m;
      return { ...p, text: m == null ? v.text : null, t: m ?? last + 0.5 };
    });
    return { special: null, list: timed.sort((a, b) => a.t - b.t) };
  }
  // ---------- שיעורים ----------
  const lessons = () => rows('l.list').map(([day, name = '', desc = '', now = '', rule = '']) => ({ day, name, desc, now, rule }));
  const anchor = l => /^(מנחה|ערבית)\s*[-−–]\s*(\d+)/.exec(l.rule);
  const anchorText = m => `${m[2] === '30' ? 'חצי שעה' : m[2] === '45' ? 'שלושת רבעי שעה' : m[2] + ' דקות'} לפני ${m[1]}`;
  const shabbatAnchor = n => rows('z.shabbat').map(prayer).find(p => !isErev(p.name) && p.name.startsWith(n));
  function lessonTime(l, sat) { // דקות מתחילת היום, או ריק אם לא נכתבה שעה
    const m = anchor(l);
    if (!m) return clock(l.rule);
    const p = shabbatAnchor(m[1]), t = p ? at(p, sat) : null;
    return t == null ? null : t - +m[2];
  }
  const isShabbat = l => /שבת/.test(l.day);
  function renderLessons(now) {
    const box = $('#lessons');
    if (!box) return;
    const r = ref(now), wd = weekday(noon(parts(now)));
    box.replaceChildren(...lessons().map(l => {
      const on = isShabbat(l) ? wd === 6 : DAYS[wd] === l.day;
      const li = el('li', 'lesson' + (on ? ' lesson--on' : ''));
      const day = el('div', 'lesson__day');
      day.append(el('b', '', l.day.replace('יום ', '')), ...(on ? [el('span', '', 'היום')] : []));
      const body = el('div', 'lesson__body');
      body.append(el('h3', '', l.name));
      if (l.desc) body.append(el('p', '', l.desc));
      if (l.now) body.append(el('span', 'lesson__now', l.now));
      li.append(day, body);
      const m = anchor(l), t = lessonTime(l, r.sat);
      if (t != null) {
        const time = el('div', 'lesson__time');
        time.append(el('b', '', fmt(t)));
        if (m) time.append(el('small', '', anchorText(m)));
        li.append(time);
      } else if (l.rule) {
        const time = el('div', 'lesson__time');
        time.append(el('b', 'lesson__after', l.rule));
        li.append(time);
      }
      return li;
    }));
  }

  const DAYS = ['יום ראשון', 'יום שני', 'יום שלישי', 'יום רביעי', 'יום חמישי', 'יום שישי', 'שבת קודש'];

  function renderToday(now) {
    if (!$('#today')) return;
    const p = parts(now), today = noon(p), sun = sunset(today);
    const after = p.mins >= sun, day = daily(today);
    $('#today-day').textContent = DAYS[weekday(today)];
    $('#today-heb').textContent = (after ? 'אור ל' : '') + hebText(after ? addDays(today, 1) : today);
    $('#today-sun').textContent = 'שקיעה ' + fmt(sun);
    const main = $('#today-main'), list = $('#today-list');
    main.replaceChildren();
    list.replaceChildren();
    let target = day, label = '', next = null;
    if (!day.special) next = day.list.find(x => !x.text && !x.lesson && x.t >= p.mins) || null;
    if (!day.special && !next) {
      target = daily(addDays(today, 1));
      label = 'מחר, ';
      next = target.special ? null : target.list.find(x => !x.text && !x.lesson);
    }
    if (target.special) {
      const name = HOL.find(h => h[0] === target.special)[1];
      main.append(el('small', '', label + 'זמנים מיוחדים'), el('b', 'today__time today__time--text', name));
      const a = el('a', 'today__more', 'לזמני ' + name);
      a.href = '#zmanim';
      a.addEventListener('click', () => selectTab('holidays', target.special));
      main.append(a);
      return;
    }
    if (!next) return;
    main.append(el('small', '', 'התפילה הקרובה'), el('b', 'today__time', fmt(next.t)), el('span', 'today__name', label + next.name));
    if (!label) {
      const diff = next.t - p.mins;
      const txt = diff === 0 ? 'מתחילה עכשיו' : diff === 1 ? 'בעוד דקה' : diff < 60 ? `בעוד ${diff} דקות` : `בעוד ${Math.floor(diff / 60)}:${pad(diff % 60)} שעות`;
      main.append(el('span', 'today__in', txt));
    }
    target.list.forEach(x => {
      const li = el('li', x === next ? 'on' : (!label && x.t < p.mins ? 'past' : ''));
      li.append(el('span', '', x.name), x.text ? el('small', '', x.text) : el('b', '', fmt(x.t)));
      list.append(li);
    });
  }

  // ---------- לוח הזמנים ----------
  const START = ['הודו', 'קורבנות', 'למנצח'];
  const noteText = n => START.includes(n) ? `מתחילים מ״${n}״` : n;
  const ref = now => { const t = noon(parts(now)), wd = weekday(t); return { fri: addDays(t, 5 - wd), sat: addDays(t, 6 - wd) }; };
  function table(key, now, holiday) {
    const ul = el('ul', 'zlist'), r = ref(now);
    rows(key).map(prayer).filter(p => holiday || !/סליחות/.test(p.name) || isSelichot(noon(parts(now)))).forEach(p => {
      if (key === 'z.shabbat' && !isErev(p.name)) lessons().filter(isShabbat).forEach(l => { // השיעור מופיע לפני התפילה שהוא צמוד אליה
        const m = anchor(l), t = lessonTime(l, r.sat);
        if (!m || t == null || shabbatAnchor(m[1])?.name !== p.name) return;
        const row = el('li', 'zrow zrow--lesson'), n = el('div', 'zrow__name'), tm = el('div', 'zrow__time');
        n.append(el('b', '', l.name), el('small', '', 'שיעור'));
        tm.append(el('b', '', fmt(t)), el('small', '', anchorText(m)));
        row.append(n, tm);
        ul.append(row);
      });
      const li = el('li', 'zrow'), name = el('div', 'zrow__name'), time = el('div', 'zrow__time');
      name.append(el('b', '', p.name));
      if (p.note) name.append(el('small', '', noteText(p.note)));
      const base = key === 'z.shabbat' ? (isErev(p.name) ? r.fri : r.sat) : now;
      const v = holiday ? (val(p, now) || p.summer || p.winter) : val(p, base);
      if (!v) { if (!holiday && (p.summer || p.winter)) return; time.append(el('b', 'zrow__sun', 'יתעדכן')); }
      else if (v.text) time.append(el('b', 'zrow__sun', v.text));
      else if (v.sun != null && holiday) time.append(el('b', 'zrow__sun', sunText(v)));
      else {
        time.append(el('b', '', fmt(minutes(v, base))));
        if (v.sun != null) time.append(el('small', '', sunText(v)));
        else {
          const o = isSummer(base) ? p.winter : p.summer;
          if (!holiday && o && o.clock != null && o.clock !== v.clock) time.append(el('small', '', `${isSummer(base) ? 'בחורף' : 'בקיץ'} ${fmt(o.clock)}`));
        }
      }
      li.append(name, time);
      ul.append(li);
    });
    return ul;
  }
  let hol = 'z.purim';
  function renderTables(now) {
    const put = (id, node) => { const n = $(id); if (n) n.replaceChildren(node); };
    put('#zt-weekday', table('z.weekday', now));
    put('#zt-shabbat', table('z.shabbat', now));
    const sd = $('#zt-shabbat-date');
    if (sd) sd.textContent = 'השבת הקרובה: ' + hebText(ref(now).sat);
    $('#zt-chips').replaceChildren(...HOL.filter(h => rows(h[0]).length).map(([k, n]) => {
      const b = el('button', 'chip' + (k === hol ? ' chip--on' : ''), n);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(k === hol));
      b.addEventListener('click', () => { hol = k; renderTables(new Date()); });
      return b;
    }));
    put('#zt-holidays', table(hol, now, true));
  }
  function selectTab(id, key) {
    if (key) { hol = key; renderTables(new Date()); }
    document.querySelectorAll('.ztab').forEach(b => { const on = b.dataset.tab === id; b.classList.toggle('ztab--on', on); b.setAttribute('aria-selected', String(on)); });
    document.querySelectorAll('.zpane').forEach(p => { p.hidden = p.dataset.pane !== id; });
  }

  // ---------- סרטונים ----------
  const VID = [['v.nusach', 'ניגונים ופיוטים'], ['v.chanuka', 'חנוכה'], ['v.rambam', 'רמב״ם']];
  let vcat = null, vorder = VID;
  function renderVideos() {
    const grid = $('#v-grid');
    if (!grid) return;
    if (!vcat) {
      const h = hebParts(new Date()); // לקראת חנוכה, הסדרה של חנוכה עולה ראשונה
      vcat = (h.month === 'Kislev' || (h.month === 'Tevet' && +h.day <= 3)) ? 'v.chanuka' : 'v.nusach';
      vorder = [...VID.filter(v => v[0] === vcat), ...VID.filter(v => v[0] !== vcat)];
    }
    $('#v-chips').replaceChildren(...vorder.map(([k, n]) => {
      const b = el('button', 'chip' + (k === vcat ? ' chip--on' : ''), `${n} (${rows(k).length})`);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(k === vcat));
      b.addEventListener('click', () => { vcat = k; renderVideos(); });
      return b;
    }));
    grid.replaceChildren(...rows(vcat).filter(r => /^https:\/\/(www\.)?(youtube\.com|youtu\.be)\//.test(r[1] || '')).map(([t, url, len], i) => {
      const a = el('a', 'vid vid--' + (i % 3));
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener';
      const play = el('span', 'vid__play');
      play.setAttribute('aria-hidden', 'true');
      a.append(play, el('b', '', t), el('span', 'vid__len', len ? len + ' דקות' : 'לצפייה'));
      return a;
    }));
  }

  // ---------- מניין השנים לחורבן (מתחלף בתשעה באב) ----------
  function churban(now) {
    const p = parts(now);
    let day = noon(p);
    if (p.mins >= sunset(day)) day = addDays(day, 1);
    const base = +(document.querySelector('meta[data-edit-meta="geula.base"]')?.content) || 3828;
    const h = hebParts(day), passed = h.month === 'Elul' || (h.month === 'Av' && +h.day >= 9);
    let days = 0, x = day;
    for (; days < 400; days++, x = addDays(x, -1)) { const k = hebParts(x); if (k.month === 'Av' && +k.day === 9) break; }
    return { years: +h.year - base - (passed ? 0 : 1), days };
  }
  function renderGeula(now) {
    const y = $('#geula-years');
    if (!y) return;
    const c = churban(now);
    y.textContent = c.years.toLocaleString('he-IL');
    $('#geula-days').textContent = c.days === 0 ? 'היום, תשעה באב' : c.days === 1 ? 'ועוד יום אחד' : `ועוד ${c.days} ימים`;
  }

  function renderAll() { const now = new Date(); renderToday(now); renderTables(now); renderLessons(now); renderGeula(now); renderVideos(); }

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.ztab').forEach(b => b.addEventListener('click', () => selectTab(b.dataset.tab)));
    const sp = special(new Date());
    if (sp) hol = sp;
    renderAll();
    setInterval(() => { renderToday(new Date()); renderGeula(new Date()); }, 30000);
    let t;
    new MutationObserver(() => { clearTimeout(t); t = setTimeout(renderAll, 60); }).observe($('#data-src'), { subtree: true, childList: true, characterData: true });

    const items = document.querySelectorAll('.rv');
    if (!('IntersectionObserver' in window)) { items.forEach(e => e.classList.add('in')); return; }
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });
    items.forEach(e => io.observe(e));
  });
  window.Zmanim = { churban, daily, sunset, special, isSummer, renderToday, hebText, fmt };
})();
