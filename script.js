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
    const z = zget(d, 'שקיעה');
    if (z != null) return z;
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
    if (s) { const g = /עיגול\s*(למטה|למעלה)?/.exec(v); return { sun: (/[-−–]/.test(s[1]) ? -1 : 1) * +s[2], round: g ? (g[1] === 'למטה' ? 'down' : g[1] === 'למעלה' ? 'up' : 'near') : null }; }
    const c = clock(v);
    if (c != null) return { clock: c };
    return v.trim() ? { text: v.trim() } : null;
  }
  function prayer([name, rule = '', note = '', flag = '']) {
    const p = { name, note, summer: null, winter: null, erev: /ערב/.test(flag) };
    const segs = rule.split(',').map(x => x.trim()).filter(Boolean);
    segs.forEach(x => {
      const m = /^(קיץ|חורף)\s*[:\-]?\s+(.*)$/.exec(x);
      if (!m) p.summer = p.winter = value(x);
      else p[m[1] === 'קיץ' ? 'summer' : 'winter'] = value(m[2]);
    });
    return p;
  }
  const val = (p, d) => isSummer(d) ? p.summer : p.winter;   // שורה שיש לה רק עונה אחת לא מוצגת בעונה השנייה
  // עיגול לחמש דקות, כמו בלוח ניסן: למטה, למעלה או לקרובה
  const rnd = (m, r) => r === 'down' ? Math.floor(m / 5) * 5 : r === 'up' ? Math.ceil(m / 5) * 5 : r === 'near' ? Math.round(m / 5) * 5 : m;
  const minutes = (v, d) => !v ? null : v.sun != null ? rnd(sunset(d) + v.sun, v.round) : v.clock != null ? v.clock : null;
  const at = (p, d) => minutes(val(p, d), d);
  const sunText = v => v.sun === 0 ? 'בשקיעה' : `${Math.abs(v.sun)} דק׳ ${v.sun < 0 ? 'לפני' : 'אחרי'} השקיעה`;

  // ---------- ימים מיוחדים ----------
  const HOL = [
    ['z.purim', 'פורים'], ['z.pesach', 'פסח'], ['z.chmpesach', 'חול המועד פסח'], ['z.shvii', 'שביעי של פסח'], ['z.shavuot', 'שבועות'], ['z.av', 'תשעה באב'],
    ['z.rh1', 'ראש השנה א׳'], ['z.rh2', 'ראש השנה ב׳'], ['z.kippur', 'יום כיפור'], ['z.sukkot', 'סוכות'], ['z.chmsukkot', 'חול המועד סוכות'], ['z.shmini', 'שמיני עצרת'], ['z.chanuka', 'חנוכה']];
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

  // ---------- סנכרון עם לוח ניסן (המסך שבבית הכנסת) ----------
  // הזמנים נקראים מהלוח. השורות שבדף הן גיבוי, כשהלוח לא זמין. שורה שמתחילה ב-+ מופיעה באתר תמיד, גם כשיש סנכרון.
  const LN = 'https://a.l-n.co.il/api/board/', LN_VER = 6;
  const LN_TYPES = { 1: 'z.weekday', 2: 'z.shabbat', 9: 'z.chanuka', 8: 'z.purim', 16: 'z.pesach', 17: 'z.chmpesach', 21: 'z.shvii', 22: 'z.shavuot', 7: 'z.av', 11: 'z.rh1', 24: 'z.rh2', 12: 'z.kippur', 13: 'z.sukkot', 15: 'z.shmini', 14: 'z.chmsukkot' };
  const LN_ROUND = { closer: 'near', '5-down': 'down', '5-up': 'up' };
  let board = null;
  const station = () => { const s = (document.querySelector('meta[data-edit-meta="ln.station"]')?.content || '').trim(); return /^\d+$/.test(s) ? s : ''; };
  // "טווח תאריכים לתצוגה" של שורה בלוח: נשמר עם השורה ונבדק לכל יום בנפרד (כמו בלוח: מתחילת היום הראשון עד סוף היום האחרון)
  function range(ms) {
    if (!ms || !+ms.byRange) return {};
    const day = s => { const t = Date.parse(s); return isNaN(t) ? null : noon(parts(new Date(t))).getTime(); };
    return { from: day(ms.beginDate), to: day(ms.endDate) };
  }
  const activeOn = (p, d) => { const t = noon(parts(d)).getTime(); return !(p.from != null && t < p.from) && !(p.to != null && t > p.to); };
  const notEnded = p => p.to == null || p.to >= noon(parts(new Date())).getTime();
  // תאריך עברי תמיד, והלועזי אחריו בסוגריים
  const hdm = t => hebText(new Date(t)).replace(/\s+\S+$/, '');
  const gdm = t => { const p = parts(new Date(t)); return `${p.d}.${p.m}`; };
  const rangeHeb = p => p.from === p.to ? hdm(p.from) : `${hdm(p.from)} עד ${hdm(p.to)}`;
  const rangeGreg = p => p.from === p.to ? gdm(p.from) : `${gdm(p.from)} עד ${gdm(p.to)}`;
  function fromBoard(data) {
    const scr = (Array.isArray(data) ? data : []).find(s => s && s.type === 'mixed' && Array.isArray(s.data));
    if (!scr) return null;
    const out = {};
    scr.data
      .filter(x => x && x.screen_type === 'prayTimes' && x.show_on_luach && x.pray && LN_TYPES[x.type?.code])
      .sort((a, b) => (+a.order || 0) - (+b.order || 0))
      .forEach(x => {
        const name = String(x.pray.label || '').trim(), note = String(x.tfila_description || '').trim();
        const round = LN_ROUND[x.roundingTime?.code] || null, rg = range(x.moreSetting), hag = x.type.code === 9 ? 'חנוכה' : '';
        if (!name) return;
        // "תפילה ללא זמן": התיאור הנוסף (למשל "מיד אחרי מנחה") מוצג במקום השעה
        if (x.isTfilaWithoutTime) { const v = { text: note || 'ללא שעה קבועה' }; (out[LN_TYPES[x.type.code]] ||= []).push({ name, note: '', hag, erev: x.is_erev_hag === true, summer: v, winter: v, ...rg }); return; }
        const times = (Array.isArray(x.times) ? x.times : []).filter(t => t && (t.code === 'sunset' ? /\d/.test(String(t.cal ?? '')) : clock(t.summer) != null || clock(t.winter) != null));
        times.forEach((t, i) => {
          const p = { name: times.length > 1 ? `${name} (מניין ${gem(i + 1)})` : name, note, hag, erev: x.is_erev_hag === true, summer: null, winter: null, ...rg };
          if (t.code === 'sunset') p.summer = p.winter = { sun: parseInt(String(t.cal).replace(/\s/g, ''), 10) || 0, round };
          else { p.summer = value(String(t.summer || '')); p.winter = value(String(t.winter || '')); }
          (out[LN_TYPES[x.type.code]] ||= []).push(p);
        });
      });
    // שעות של שיעורי שבת (את השיעורים עצמם, עם הפירוט, כותבים באתר)
    const ls = scr.data.filter(x => x && x.screen_type === 'lessons' && x.show_on_luach && x.selectedType?.code === 2 && x.times && typeof x.times === 'object' && !Array.isArray(x.times)).map(x => {
      const t = x.times, round = LN_ROUND[x.roundingTime?.code] || null;
      if (t.code === 'sunset' && /\d/.test(String(t.cal ?? ''))) return { name: String(x.nameShior || ''), sun: parseInt(String(t.cal).replace(/\s/g, ''), 10) || 0, round };
      const c = clock(String(t.time || t.clock || t.print || ''));
      return c != null ? { name: String(x.nameShior || ''), clock: c } : null;
    }).filter(Boolean);
    if (ls.length) out._lessons = ls;
    // שיעורי החגים
    scr.data.filter(x => x && x.screen_type === 'lessons' && x.show_on_luach && LN_TYPES[x.selectedType?.code] && x.selectedType.code > 2 && x.times && !Array.isArray(x.times)).forEach(x => {
      const t = x.times, round = LN_ROUND[x.roundingTime?.code] || null, rav = String(x.nameRav || '').trim();
      const p = { name: String(x.nameShior || '').trim(), note: rav && rav !== 'רב בית הכנסת' ? rav : '', lesson: true, summer: null, winter: null };
      if (!p.name) return;
      if (t.code === 'sunset' && /\d/.test(String(t.cal ?? ''))) p.summer = p.winter = { sun: parseInt(String(t.cal).replace(/\s/g, ''), 10) || 0, round };
      else { p.summer = value(String(t.summer || '')); p.winter = value(String(t.winter || '')); }
      ((out._hl ||= {})[LN_TYPES[x.selectedType.code]] ||= []).push(p);
    });
    // זמני היום שמוצגים בלוח, וקובצי הזמנים שהלוח עצמו משתמש בהם
    out._times = (scr.timesDay || []).filter(z => z && z.checked && z.tab === 'times').map(z => ({ name: String(z.name).replace(/\s+/g, ' ').trim(), group: +z.group || 0 }));
    const gs = (Array.isArray(data) ? data : []).find(s => s && s.general_setting)?.general_setting;
    if (gs && gs.ofek && gs.ofek.src) out._ofek = { src: gs.ofek.src, base: gs.ofek.time_base || '', upd: String(gs.ofek.updated_at || ''), before: +gs.shabat_min_befor_sunset || 20 };
    // מודעות (התמונות שמתחלפות במסך)
    const ms = (Array.isArray(data) ? data : []).find(s => s && s.type === 'messages' && Array.isArray(s.data));
    if (ms) out._msgs = ms.data.filter(x => x && x.inScreen && !x.draft && /^[\w.-]+\.(jpe?g|png|webp)$/i.test(x.file_name || '')).map(x => ({
      name: String(x.name || ''), file: x.file_name, a: +x.beginDate || 0, b: +x.finishDate || 0, days: Array.isArray(x.daysInWeek) ? x.daysInWeek.map(Number) : null,
      between: x.timeType === 'between', sh: +x.time_start_h || 0, sm: +x.time_start_m || 0, eh: x.time_end_h == null ? 23 : +x.time_end_h, em: x.time_end_m == null ? 59 : +x.time_end_m, order: +x.order || 0 }));
    // לעילוי נשמת: שם, שם האם ותאריך הפטירה בלבד (בלי טלפונים ובלי פרטי התורמים)
    const rip = (Array.isArray(data) ? data : []).find(s => s && s.type === 'rip' && Array.isArray(s.data));
    if (rip) out._rip = rip.data.filter(x => x && String(x.name || '').trim()).sort((a, b) => (+a.order || 0) - (+b.order || 0))
      .map(x => ({ name: String(x.name).trim(), mom: String(x.mam_name || '').trim(), date: String(x.hebrew_deathDate || '').trim(), byHeb: x.byJewish !== false, greg: /^-?\d+$/.test(String(x.Gregorian_deathDate || '')) ? +x.Gregorian_deathDate : null }));
    return Object.keys(out).some(k => k[0] !== '_') ? out : null;
  }
  // שיעור באתר מזוהה בלוח לפי מילה משותפת בשם (גמרא, תהלים...)
  const LSTOP = ['ספר', 'מסכת', 'פרש', 'שער', 'עם', 'בעין'];
  const words = s => String(s).replace(/[יו]/g, '').replace(/["׳״'`\-–,.:()]/g, ' ').split(/\s+/).filter(w => w.length >= 3 && !LSTOP.includes(w));
  function boardLesson(l) {
    if (!board || !board._lessons || !/שבת/.test(l.day)) return null;
    const w = words(l.name);
    return board._lessons.find(b => words(b.name).some(x => w.includes(x))) || null;
  }
  const plusName = r => [r[0].replace(/^\+\s*/, ''), ...r.slice(1)];
  // השורות של היום: מהלוח, ואם אין סנכרון, מהדף. שורות + נכנסות לפי השעה שלהן.
  // עם תאריך: רק שורות שהטווח שלהן כולל את היום הזה. בלי תאריך: כל השורות שהטווח שלהן עוד לא נגמר.
  // אפשר לבקש כמה סוגים יחד (חול וחנוכה). שורות + נלקחות מהסוג הראשון.
  function list(key, d) {
    const keys = [].concat(key);
    if (!board) return rows(keys[0]).map(r => prayer(plusName(r)));
    const out = keys.flatMap(k => board[k] || []).filter(p => d ? activeOn(p, d) : notEnded(p));
    rows(keys[0]).filter(r => r[0].startsWith('+')).map(r => prayer(plusName(r))).forEach(p => {
      const t = d && at(p, d);
      let i = t == null ? -1 : out.findIndex(q => !isErev(q) && at(q, d) > t);
      // שורת מילים כמו "בין מנחה לערבית" נכנסת מיד אחרי התפילה שהיא מזכירה
      const w = t == null && d && /(?:בין|אחרי)\s+(\S+)/.exec(val(p, d)?.text || '');
      if (w) { const j = out.findIndex(q => q.name === w[1]); if (j >= 0) i = j + 1; }
      if (i < 0) out.push(p); else out.splice(i, 0, p);
    });
    return out;
  }
  function useBoard(b) {
    board = b;
    if (b && b._ofek) syncZmanim(b._ofek);
    const s = $('#zt-sync'), f = $('.zfoot');
    if (s) s.hidden = !b;
    if (f) f.hidden = !!b; // ההערה על סטייה בחישוב השקיעה נחוצה רק בלי סנכרון
    renderAll();
  }
  async function syncBoard() {
    const st = station();
    if (!st || !window.fetch) return;
    const key = 'ln-board-' + st;
    let cache = null;
    try { cache = JSON.parse(localStorage.getItem(key)); } catch (e) { cache = null; }
    if (cache && cache.v === LN_VER && cache.rows) useBoard(cache.rows);
    const get = async u => {
      const c = new AbortController(), t = setTimeout(() => c.abort(), 10000);
      try { const r = await fetch(u, { signal: c.signal, cache: 'no-store' }); if (!r.ok) throw new Error(r.status); return await r.json(); } finally { clearTimeout(t); }
    };
    try {
      const lu = (await get(`${LN}lastUpdate/${st}`))?.lastUpdate ?? null;
      if (cache && cache.v === LN_VER && lu != null && cache.lu === lu && Date.now() - cache.at < 6 * 36e5) return;
      const b = fromBoard(await get(`${LN}${st}`));
      if (!b) return;
      try { localStorage.setItem(key, JSON.stringify({ v: LN_VER, lu, at: Date.now(), rows: b })); } catch (e) { /* אין מקום בדפדפן */ }
      useBoard(b);
    } catch (e) { /* הלוח לא זמין כרגע: נשארים עם הזמנים האחרונים שנשמרו */ }
  }

  // ---------- זמני היום, מאותם קבצים שהלוח משתמש בהם ----------
  let zm = null;
  const SIM = { 'זריחה': 'זריחה נראית', 'זריחה נראית': 'זריחה', 'שקיעה': 'שקיעה נראית', 'שקיעה נראית': 'שקיעה', 'צאת הכוכבים': 'צאת הכוכבים דקות שוות', 'צאת הכוכבים דקות שוות': 'צאת הכוכבים', 'עמוד השחר 72 דקות': 'עמוד השחר 90 דקות', 'עמוד השחר 90 דקות': 'עמוד השחר 72 דקות' };
  const ZKEYS = ['עמוד השחר 72 דקות', 'עמוד השחר 90 דקות', 'זריחה', 'זריחה נראית', 'סוף זמן ק"ש מג"א', 'סוף זמן ק"ש גר"א/ בעל התניא', 'סוף זמן תפילה מג"א', 'סוף זמן תפילה גר"א / בעל התניא', 'חצות', 'פלג המנחה', 'שקיעה', 'שקיעה נראית', 'צאת הכוכבים', 'צאת הכוכבים דקות שוות', 'צאת שבת וחג', 'כניסת הצום', 'צאת הצום', "סוף זמן שריפת חמץ מג''א", "סוף זמן שריפת חמץ הגר''א"];
  const ddmm = d => { const p = parts(d); return [`${pad(p.d)}/${pad(p.m)}`, p.y]; };
  // שעה מהקובץ (שעון חורף), ובקיץ מוסיפים שעה, כמו בלוח
  function zget(d, name) {
    if (!zm) return null;
    let [k, y] = ddmm(d);
    const prim = zm.days[`${k}/${y}`];
    let v = prim && prim[name];
    if (!v && zm.hasBase) { if (k === '29/02') k = '28/02'; const b = zm.base[k]; v = b && (b[name] || b[SIM[name]]); }
    if (!v && prim && !zm.hasBase) v = prim[SIM[name]];
    const c = clock(v);
    return c == null ? null : c + (isSummer(d) ? 60 : 0);
  }
  function trimZ(json, keep) {
    const out = {};
    for (const [k, v] of Object.entries(json || {})) {
      if (!keep(k) || !v || typeof v !== 'object') continue;
      const o = {};
      ZKEYS.forEach(z => { if (v[z]) o[z] = String(v[z]).slice(0, 5); });
      out[k] = o;
    }
    return out;
  }
  async function syncZmanim(of) {
    if (!of || !window.fetch) return;
    const key = 'ln-zmanim', today = noon(parts(new Date()));
    let cache = null;
    try { cache = JSON.parse(localStorage.getItem(key)); } catch (e) { cache = null; }
    const fresh = c => c && c.v === LN_VER && c.upd === of.upd && c.src === of.src && c.days[`${ddmm(addDays(today, 30)).join('/')}`];
    if (fresh(cache)) { zm = cache; renderAll(); return; }
    const url = s => 'https://a.l-n.co.il/' + String(s).replace(/^\/+/, '');
    const get = async u => { const c = new AbortController(), t = setTimeout(() => c.abort(), 20000); try { const r = await fetch(u, { signal: c.signal }); if (!r.ok) throw new Error(r.status); return await r.json(); } finally { clearTimeout(t); } };
    try {
      const want = new Set(Array.from({ length: 62 }, (_, i) => ddmm(addDays(today, i - 1)).join('/')));
      const days = trimZ(await get(url(of.src)), k => want.has(k));
      let base = {};
      if (of.base) base = trimZ(await get(url(of.base)), k => /^\d\d\/\d\d\/\d{4}$/.test(k));
      const b2 = {};
      Object.entries(base).forEach(([k, v]) => { b2[k.slice(0, 5)] = v; });
      zm = { v: LN_VER, upd: of.upd, src: of.src, days, base: b2, hasBase: !!of.base && Object.keys(b2).length > 0 };
      try { localStorage.setItem(key, JSON.stringify(zm)); } catch (e) { /* אין מקום בדפדפן */ }
      renderAll();
    } catch (e) { if (cache && cache.days) { zm = cache; renderAll(); } }
  }
  const ZNAME = { 'עמוד השחר 72 דקות': 'עלות השחר', 'עמוד השחר 90 דקות': 'עלות השחר', 'זריחה': 'זריחה', 'שקיעה': 'שקיעה', 'צאת הכוכבים': 'צאת הכוכבים', 'סוף זמן ק"ש מג"א': 'סוף זמן קריאת שמע', 'סוף זמן ק"ש גר"א/ בעל התניא': 'סוף זמן קריאת שמע', 'סוף זמן תפילה מג"א': 'סוף זמן תפילה', 'סוף זמן תפילה גר"א / בעל התניא': 'סוף זמן תפילה', 'חצות': 'חצות היום', 'פלג המנחה': 'פלג המנחה' };
  const ZSUB = { 'עמוד השחר 72 דקות': '72 דקות', 'עמוד השחר 90 דקות': '90 דקות', 'סוף זמן ק"ש מג"א': 'מגן אברהם', 'סוף זמן ק"ש גר"א/ בעל התניא': 'הגר״א ובעל התניא', 'סוף זמן תפילה מג"א': 'מגן אברהם', 'סוף זמן תפילה גר"א / בעל התניא': 'הגר״א ובעל התניא' };
  // תענית: הימים שבהם מציגים תחילת וסוף הצום
  function fast(d) {
    const h = hebParts(d), n = +h.day, mo = h.month, wd = weekday(d);
    if (mo === 'Tishri' && (n === 3 && wd !== 6 || n === 4 && wd === 0)) return 'צום גדליה';
    if (mo === 'Tevet' && n === 10) return 'עשרה בטבת';
    if ((mo === 'Adar' || mo === 'Adar II') && (n === 13 && wd !== 6 || n === 11 && wd === 4)) return 'תענית אסתר';
    if (mo === 'Tamuz' && (n === 17 && wd !== 6 || n === 18 && wd === 0)) return 'שבעה עשר בתמוז';
    if (mo === 'Av' && (n === 9 && wd !== 6 || n === 10 && wd === 0)) return 'תשעה באב';
    return null;
  }
  function dayZmanim(d) {
    const out = [];
    if (!zm || !board || !board._times) return out;
    const wd = weekday(d), h = hebParts(d), fn = fast(d);
    board._times.forEach(z => {
      if (z.group >= 1 && z.group <= 3) { const t = zget(d, z.name); if (t != null) out.push({ name: ZNAME[z.name] || z.name, sub: ZSUB[z.name] || '', t }); }
      else if (z.group === 4 && /כניסת/.test(z.name) && wd === 5) { const s = zget(d, 'שקיעה'); if (s != null) out.push({ name: 'הדלקת נרות וכניסת שבת', sub: `${board._ofek?.before || 20} דק׳ לפני השקיעה`, t: s - (board._ofek?.before || 20) }); }
      else if (z.group === 4 && /צאת/.test(z.name) && wd === 6) { const t = zget(d, 'צאת שבת וחג'); if (t != null) out.push({ name: 'צאת השבת', sub: '', t }); }
      else if (z.group === 5 && fn && /כניסת הצום/.test(z.name)) {
        const t = fn === 'תשעה באב' ? zget(addDays(d, -1), 'שקיעה') : zget(d, 'כניסת הצום');
        if (t != null) out.push({ name: fn === 'תשעה באב' ? 'תחילת הצום (אמש, בשקיעה)' : 'תחילת הצום', sub: fn, t });
      }
      else if (z.group === 5 && fn && /צאת הצום/.test(z.name)) { const t = zget(d, 'צאת הצום'); if (t != null) out.push({ name: 'סוף הצום', sub: fn, t }); }
      else if (z.group === 5 && h.month === 'Nisan' && +h.day === 14 && /חמץ/.test(z.name)) {
        const k = /אכילת/.test(z.name) ? 'סוף זמן תפילה מג"א' : /הגר/.test(z.name) ? "סוף זמן שריפת חמץ הגר''א" : "סוף זמן שריפת חמץ מג''א";
        const t = zget(d, k);
        if (t != null) out.push({ name: /אכילת/.test(z.name) ? 'סוף זמן אכילת חמץ' : 'סוף זמן ביעור חמץ', sub: /הגר/.test(z.name) ? 'הגר״א' : 'מגן אברהם', t });
      }
    });
    return out.sort((a, b) => a.t - b.t);
  }
  function renderDay(now) {
    const box = $('#zday');
    if (!box) return;
    const d = noon(parts(now)), list = dayZmanim(d);
    box.hidden = !list.length;
    if (!list.length) return;
    $('#zday-date').textContent = `${DAYS[weekday(d)]}, ${hebText(d)}`;
    const ul = el('ul', 'zlist zlist--day'), p = parts(now);
    list.forEach(z => {
      const li = el('li', 'zrow' + (z.t < p.mins ? ' zrow--past' : '')), n = el('div', 'zrow__name'), tm = el('div', 'zrow__time');
      n.append(el('b', '', z.name));
      if (z.sub) n.append(el('small', '', z.sub));
      tm.append(el('b', '', fmt(z.t)));
      li.append(n, tm);
      ul.append(li);
    });
    $('#zday-list').replaceChildren(ul);
  }
  // ---------- לעילוי נשמת, מהלוח ----------
  const gersh = s => s.length > 1 ? s.slice(0, -1) + '״' + s.slice(-1) : s + '׳';
  function ripDate(s) { // "יג טבת תשנג" הופך ל"י״ג בטבת תשנ״ג"
    const w = s.replace(/["׳״']/g, '').split(/\s+/).filter(Boolean);
    if (w.length < 3 || !/^[א-ת]{1,2}$/.test(w[0]) || !/^[א-ת]{3,5}$/.test(w[w.length - 1])) return s;
    const mon = w.slice(1, -1).map(x => x.length === 1 ? x + '׳' : x).join(' ');
    return `${gersh(w[0])} ב${mon} ${gersh(w[w.length - 1])}`;
  }
  function renderRip() {
    const box = $('#neshamot'), ul = $('#neshamot-list');
    if (!box || !ul) return;
    const list = board && board._rip || [];
    box.hidden = !list.length;
    ul.replaceChildren(...list.map(x => {
      const li = el('li', 'neshama');
      li.append(el('b', '', x.name));
      if (x.mom) li.append(el('span', '', 'שם האם: ' + x.mom));
      // בלוח, אזכרה שנקבעה לפי התאריך הלועזי נשמרת עם תאריך לועזי, והתאריך העברי שלה לא תמיד מעודכן
      const g = x.greg != null ? new Intl.DateTimeFormat('he-IL', { timeZone: TZ, day: 'numeric', month: 'numeric', year: 'numeric' }).format(new Date(x.greg * 1000)) : '';
      if (!x.byHeb && g) li.append(el('small', '', 'נלב״ע ' + g));
      else if (x.date) li.append(el('small', '', 'נלב״ע ' + ripDate(x.date)));
      return li;
    }));
  }
  // ---------- מודעות מהלוח ----------
  function renderNotices(now) {
    const sec = $('#notices'), grid = $('#notices-grid');
    if (!sec || !grid) return;
    const t = now.getTime(), p = parts(now), wd = weekday(noon(p)) + 1, m = p.mins;
    const list = (board && board._msgs || []).filter(x => x.a <= t && t <= x.b && (!x.days || x.days.includes(wd)) && (!x.between || (m >= x.sh * 60 + x.sm && m <= x.eh * 60 + x.em))).sort((a, b) => a.order - b.order);
    sec.hidden = !list.length;
    grid.replaceChildren(...list.map(x => {
      const a = el('a', 'notice'), img = el('img');
      a.href = 'https://a.l-n.co.il/storage/messages/' + encodeURIComponent(x.file);
      a.target = '_blank';
      a.rel = 'noopener';
      img.src = a.href;
      img.alt = x.name || 'מודעה';
      img.loading = 'lazy';
      img.decoding = 'async';
      img.addEventListener('error', () => a.remove());
      a.append(img);
      return a;
    }));
  }

  // ---------- התראות ושינויים חד-פעמיים ----------
  const dmy = s => { const m = /(\d{1,2})[./](\d{1,2})[./](\d{4})/.exec(s || ''); return m ? `${m[3]}-${pad(+m[2])}-${pad(+m[1])}` : ''; };
  const isoDay = d => { const p = parts(d); return `${p.y}-${pad(p.m)}-${pad(p.d)}`; };
  function renderAlerts(now) {
    const box = $('#alerts'), ul = $('#alerts-list');
    if (!box || !ul) return;
    const today = isoDay(now);
    const list = rows('alerts').map(([d, ...t]) => ({ until: dmy(d), text: t.join(' | ').trim() })).filter(a => a.until && a.text && a.until >= today).sort((a, b) => a.until < b.until ? -1 : 1);
    box.hidden = !list.length;
    ul.replaceChildren(...list.map(a => el('li', a.until === today ? 'alerts__today' : '', a.text)));
  }
  // הודעת שינוי של אותו יום ("מנחה ... בשעה 16:15") מעדכנת לבד את השעה.
  // רק כשיש בה תפילה אחת ושעה אחת, כדי לא לנחש. "שינוי חד-פעמי" גובר עליה
  function fromAlerts(day, list) {
    rows('alerts').forEach(([dt, ...t]) => {
      const text = t.join(' ');
      if (dmy(dt) !== day) return;
      const names = [...new Set(text.match(/שחרית|מנחה|ערבית|סליחות/g))];
      const times = [...text.matchAll(/בשעה\s*(\d{1,2}:\d{2})/g)];
      if (names.length !== 1 || times.length !== 1) return;
      const v = value(times[0][1]);
      const p = v && list.find(q => !q.lesson && q.name.startsWith(names[0]));
      if (p) p.summer = p.winter = v;
    });
  }
  function overrides(d, list) {
    const day = isoDay(d);
    fromAlerts(day, list);
    rows('z.override').forEach(([dt, name = '', rule = '', note = '']) => {
      if (dmy(dt) !== day || !name) return;
      const v = value(rule);
      if (!v) return;
      // "מנחה וערבית" בשינוי מתאים גם לשורה "מנחה" (למשל בחנוכה, כשבלוח מנחה וערבית נפרדות)
      const p = list.find(q => !q.lesson && (q.name === name || q.name.startsWith(name) || name.startsWith(q.name + ' ')));
      if (p) { p.summer = p.winter = v; if (note) p.note = note; }
      else list.push({ name, note, summer: v, winter: v });
    });
    return list;
  }

  const isErev = p => p.erev === true || /ליל שבת|ערב שבת|קבלת שבת/.test(p.name);
  // חנוכה: כ״ה בכסלו ושבעת הימים שאחריו. בימי החול של חנוכה אין שיעורים (בשבת יש)
  const isChanuka = d => { for (let n = 0; n < 8; n++) { const h = hebParts(addDays(d, -n)); if (h.month === 'Kislev' && +h.day === 25) return true; } return false; };
  const noLessons = d => weekday(d) !== 6 && isChanuka(d);
  function daily(d) {
    const sp = special(d);
    if (sp) return { special: sp, list: [] };
    const wd = weekday(d);
    const chol = list(['z.weekday', 'z.chanuka'], d), shab = list('z.shabbat', d);
    let day;
    if (wd === 6) day = shab.filter(p => !isErev(p)).concat(lessons().filter(isShabbat).map(l => ({ l, t: lessonTime(l, d) })).filter(x => x.t != null).map(x => ({ name: 'שיעור: ' + x.l.name, note: '', lesson: true, summer: { clock: x.t }, winter: { clock: x.t } })));
    else {
      day = chol.filter(p => !/סליחות/.test(p.name) || isSelichot(d));
      const mt = p => /שני/.test(p.note) && /חמישי/.test(p.note);
      const useMT = day.some(mt) && (wd === 1 || wd === 4);
      day = day.filter(p => (useMT && p.name === 'שחרית') ? mt(p) : !mt(p));
      if (wd === 5) day = day.filter(p => !/מנחה|ערבית/.test(p.name) && !val(p, d)?.text).concat(shab.filter(isErev));
    }
    day = overrides(d, day.map(p => ({ ...p })));
    if (noLessons(d)) day = day.filter(p => !/לימוד|שיעור/.test(p.name));
    // שיעור של יום חול שצמוד לתפילה ("אחרי ערבית") מופיע בסוף הרשימה
    if (wd !== 6 && !noLessons(d)) lessons().filter(l => l.day === DAYS[wd] && l.rule && lessonTime(l, d) == null).forEach(l => day.push({ name: 'שיעור: ' + l.name, note: '', lesson: true, summer: { text: l.rule }, winter: { text: l.rule } }));
    // שורת מילים (כמו לימוד) נשארת צמודה לתפילה שלפניה
    let last = 0;
    const timed = day.filter(p => val(p, d)).map(p => {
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
  const shabbatAnchor = n => list('z.shabbat', null).find(p => !isErev(p) && p.name.startsWith(n));
  function lessonTime(l, sat) { // דקות מתחילת היום, או ריק אם לא נכתבה שעה
    const b = boardLesson(l);
    if (b) return b.sun != null ? rnd(sunset(sat) + b.sun, b.round) : b.clock;
    const m = anchor(l);
    if (!m) { const v = value(l.rule || ''); return v && v.sun != null ? minutes(v, sat) : clock(l.rule); }
    const p = shabbatAnchor(m[1]), t = p ? at(p, sat) : null;
    return t == null ? null : t - +m[2];
  }
  const isShabbat = l => /שבת/.test(l.day);
  // ההסבר הקטן ליד שעת השיעור
  const lessonHint = l => { const b = boardLesson(l), m = anchor(l); if (b) return b.sun != null ? sunText({ sun: b.sun }) : ''; if (m) return anchorText(m); const v = value(l.rule || ''); return v && v.sun != null ? sunText(v) : ''; };
  // לפני איזו תפילה מופיע שיעור השבת בלוח
  function lessonBefore(l, sat, pl) {
    const t = lessonTime(l, sat);
    if (t == null) return null;
    const m = !boardLesson(l) && anchor(l);
    if (m) return shabbatAnchor(m[1])?.name ?? null;
    return pl.find(q => !isErev(q) && at(q, sat) != null && at(q, sat) > t)?.name ?? '';
  }
  function renderLessons(now) {
    const box = $('#lessons');
    if (!box) return;
    const r = ref(now), wd = weekday(noon(parts(now))), off = noLessons(now);
    const notice = off ? [el('li', 'lesson lesson--off', 'בימי החול של חנוכה אין שיעורים. השיעורים חוזרים אחרי חנוכה.')] : [];
    box.replaceChildren(...notice, ...lessons().map(l => {
      const on = !off && (isShabbat(l) ? wd === 6 : DAYS[wd] === l.day);
      const li = el('li', 'lesson' + (on ? ' lesson--on' : ''));
      const day = el('div', 'lesson__day');
      day.append(el('b', '', l.day.replace('יום ', '')), ...(on ? [el('span', '', 'היום')] : []));
      const body = el('div', 'lesson__body');
      body.append(el('h3', '', l.name));
      if (l.desc) body.append(el('p', '', l.desc));
      if (l.now) body.append(el('span', 'lesson__now', l.now));
      li.append(day, body);
      const t = lessonTime(l, r.sat), hint = lessonHint(l);
      if (t != null) {
        const time = el('div', 'lesson__time');
        time.append(el('b', '', fmt(t)));
        if (hint) time.append(el('small', '', hint));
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

  // "התפילה הקרובה" רק לתפילות אמיתיות. שיר השירים, תהילים, לימוד וכדומה לא נחשבים
  const isPrayer = x => !x.text && !x.lesson && /מנחה|ערבית|שחרית|סליחות|נעילה|מעריב/.test(x.name);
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
    if (!day.special) next = day.list.find(x => isPrayer(x) && x.t >= p.mins) || null;
    if (!day.special && !next) {
      target = daily(addDays(today, 1));
      label = 'מחר, ';
      next = target.special ? null : target.list.find(isPrayer);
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
  // התאריך הקרוב של חג, כדי לדעת אם הוא בקיץ או בחורף
  const hcache = {};
  function holDate(key) {
    const t = noon(parts(new Date())), id = key + t.getTime();
    if (!(id in hcache)) {
      hcache[id] = null;
      for (let i = 0; i < 400; i++) { const x = addDays(t, i); if (special(x) === key) { hcache[id] = x; break; } }
    }
    return hcache[id];
  }
  function table(key, now, holiday) {
    const ul = el('ul', 'zlist'), r = ref(now), hd = holiday ? (holDate(key) || noon(parts(now))) : null;
    // ימי חול: בשבת מראים את יום ראשון. בימי חנוכה נכנסות שורות החנוכה של אותו יום.
    const today = noon(parts(now)), wday = weekday(today) === 6 ? addDays(today, 1) : today;
    const pl = holiday ? list(key, holDate(key) ? hd : null)
      : key === 'z.weekday' ? list([key, 'z.chanuka'], wday)
      : list(key, key === 'z.shabbat' ? r.sat : today);
    // שיעורי החג בסוף הרשימה: בלוח לא כתוב אם השיעור בערב החג או ביום החג עצמו
    if (holiday && board && board._hl && board._hl[key]) pl.push(...board._hl[key]);
    const lessonRow = l => {
      const row = el('li', 'zrow zrow--lesson'), n = el('div', 'zrow__name'), tm = el('div', 'zrow__time'), hint = lessonHint(l);
      n.append(el('b', '', l.name), el('small', '', 'שיעור'));
      tm.append(el('b', '', fmt(lessonTime(l, r.sat))));
      if (hint) tm.append(el('small', '', hint));
      row.append(n, tm);
      return row;
    };
    const noL = !holiday && key === 'z.weekday' && noLessons(wday);
    pl.filter(p => holiday || !/סליחות/.test(p.name) || isSelichot(noon(parts(now)))).filter(p => !noL || !/לימוד|שיעור/.test(p.name)).forEach(p => {
      if (key === 'z.shabbat' && !isErev(p)) lessons().filter(isShabbat).forEach(l => { // השיעור מופיע לפני התפילה שאחריו
        if (lessonBefore(l, r.sat, pl) === p.name) ul.append(lessonRow(l));
      });
      const li = el('li', 'zrow' + (p.lesson ? ' zrow--lesson' : '')), name = el('div', 'zrow__name'), time = el('div', 'zrow__time');
      name.append(el('b', '', p.name));
      if (p.lesson) name.append(el('small', '', p.note ? 'שיעור · ' + p.note : 'שיעור'));
      else {
        const sm = [p.note ? noteText(p.note) : '', !holiday && p.hag ? p.hag : '', holiday && p.from != null ? rangeHeb(p) : ''].filter(Boolean).join(' · ');
        if (sm) {
          const s = el('small', '', sm);
          if (holiday && p.from != null) { const g = el('span', '', ` (${rangeGreg(p)})`); g.style.fontSize = '.85em'; g.style.opacity = '.8'; s.append(g); }
          name.append(s);
        }
      }
      const base = key === 'z.shabbat' ? (isErev(p) ? r.fri : r.sat) : now;
      const v = holiday ? (val(p, hd) || p.summer || p.winter) : val(p, base);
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
    if (key === 'z.shabbat') lessons().filter(isShabbat).filter(l => lessonBefore(l, r.sat, pl) === '').forEach(l => ul.append(lessonRow(l))); // שיעור אחרי כל התפילות
    return ul;
  }
  let hol = 'z.purim';
  function renderTables(now) {
    const put = (id, node) => { const n = $(id); if (n) n.replaceChildren(node); };
    put('#zt-weekday', table('z.weekday', now));
    put('#zt-shabbat', table('z.shabbat', now));
    const sd = $('#zt-shabbat-date');
    if (sd) {
      const rr = ref(now), s = zm ? zget(rr.fri, 'שקיעה') : null, out = zm ? zget(rr.sat, 'צאת שבת וחג') : null, bf = board?._ofek?.before || 20;
      sd.textContent = 'השבת הקרובה: ' + hebText(rr.sat);
      if (s != null && out != null) sd.append(el('span', 'znote__line', `כניסת השבת ${fmt(s - bf)} · צאת השבת ${fmt(out)}`));
    }
    $('#zt-chips').replaceChildren(...HOL.filter(h => list(h[0], null).length).map(([k, n]) => {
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
      const id = ytId(url);
      if (id) a.addEventListener('click', e => { if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return; e.preventDefault(); openVideo(id, t, url); });
      return a;
    }));
  }

  // ---------- נגן סרטונים בתוך האתר ----------
  const ytId = url => (/(?:[?&]v=|youtu\.be\/|\/shorts\/|\/embed\/)([\w-]{11})/.exec(url || '') || [])[1] || '';
  let player = null;
  // עוצרים את הסרטון מיד, כדי שהקול לא ימשיך אחרי הסגירה
  function stopVideo() { if (!player) return; $('.player__box', player).replaceChildren(); document.documentElement.classList.remove('player-open'); }
  function closeVideo() { stopVideo(); if (player && player.open) player.close(); }
  function openVideo(id, title, url) {
    if (!player) {
      player = el('dialog', 'player');
      player.setAttribute('aria-label', 'נגן סרטונים');
      const head = el('div', 'player__head'), close = el('button', 'player__close');
      close.type = 'button';
      close.setAttribute('aria-label', 'סגירת הסרטון');
      close.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
      close.addEventListener('click', closeVideo);
      head.append(el('b', 'player__title'), close);
      const box = el('div', 'player__box'), link = el('a', 'player__yt', 'לצפייה ביוטיוב');
      link.target = '_blank';
      link.rel = 'noopener';
      player.append(head, box, link);
      player.addEventListener('click', e => { if (e.target === player) closeVideo(); }); // לחיצה מחוץ לנגן סוגרת
      player.addEventListener('close', stopVideo); // גם ביציאה במקש Esc
      document.body.append(player);
    }
    $('.player__title', player).textContent = title;
    const link = $('.player__yt', player);
    link.href = url;
    const f = el('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1`;
    f.title = title;
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    f.allowFullscreen = true;
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    $('.player__box', player).replaceChildren(f);
    document.documentElement.classList.add('player-open');
    if (player.showModal) player.showModal(); else window.open(url, '_blank', 'noopener');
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

  function renderAll() { const now = new Date(); renderToday(now); renderDay(now); renderNotices(now); renderRip(); renderAlerts(now); renderTables(now); renderLessons(now); renderGeula(now); renderVideos(); }

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.ztab').forEach(b => b.addEventListener('click', () => selectTab(b.dataset.tab)));
    const sp = special(new Date());
    if (sp) hol = sp;
    else { const h = hebParts(new Date()); if (h.month === 'Kislev' || (h.month === 'Tevet' && +h.day <= 3)) hol = 'z.chanuka'; }
    renderAll();
    syncBoard();
    setInterval(() => { renderToday(new Date()); renderDay(new Date()); renderGeula(new Date()); }, 30000);
    setInterval(syncBoard, 30 * 6e4);
    let t;
    new MutationObserver(() => { clearTimeout(t); t = setTimeout(renderAll, 60); }).observe($('#data-src'), { subtree: true, childList: true, characterData: true });

    // שותפי ברכת השנה: בונים שתי שורות נעות מתוך רשימת השמות (שנערכת באזור הניהול)
    const pSrc = $('#bp-names');
    if (pSrc) {
      const buildPartners = () => {
        const names = [...pSrc.children].map(li => li.textContent.trim()).filter(Boolean);
        const half = Math.ceil(names.length / 2);
        [[$('#pm1'), names.slice(0, half)], [$('#pm2'), names.slice(half)]].forEach(([ul, arr]) => {
          if (!ul) return;
          const twice = arr.concat(arr);
          ul.replaceChildren(...twice.map(n => el('li', null, n)));
        });
      };
      buildPartners();
      new MutationObserver(buildPartners).observe(pSrc, { childList: true, subtree: true, characterData: true });
    }

    // האפליקציה: שמירה לעבודה בלי אינטרנט (רק באתר החי, לא בעריכה)
    if ('serviceWorker' in navigator && location.protocol === 'https:' && !/[?&]admin/.test(location.search)) navigator.serviceWorker.register('sw.js').catch(() => {});

    const items = document.querySelectorAll('.rv');
    if (!('IntersectionObserver' in window)) { items.forEach(e => e.classList.add('in')); return; }
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });
    items.forEach(e => io.observe(e));
  });
  window.Zmanim = { renderAlerts, ripDate, churban, daily, dayZmanim, zget, fast, zm: () => zm, fromBoard, syncBoard, list, holDate, board: () => board, sunset, special, isSummer, renderToday, hebText, fmt };
})();
