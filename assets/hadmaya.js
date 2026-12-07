  /* הדמיית שם ההנצחה על המבנה החדש. משמשת בדף הבית ובדף ההנצחה. */
(function () {
  document.querySelectorAll('[data-hadmaya]').forEach(root => {
  const q = k => root.querySelector('[data-hd="' + k + '"]');
    const cv = q('cv'), ctx = cv.getContext('2d');
    const kind = q('kind'), nameIn = q('name'), extraIn = q('extra');
    const img = new Image();
    img.src = root.dataset.img;
    // אזור התקריב בתמונה המקורית (1320x880)
    const CLOSE = { x: 360, y: 280, w: 460, h: 320 };
    let view = 'close';

    const clean = s => (s || '').replace(/\s+/g, ' ').trim();
    const texts = () => {
      const n = clean(nameIn.value), e = clean(extraIn.value);
      return { k: kind.value, n: n || 'שם יקירכם', e, empty: !n };
    };

    // מקטין את הגופן עד שהשורה נכנסת ברוחב
    function fit(c, text, weight, family, size, maxW) {
      let s = size;
      do { c.font = `${weight} ${s}px ${family}`; if (c.measureText(text).width <= maxW) break; s -= .5; } while (s > 4);
      return s;
    }
    // שבירת שם לשורות לפי רוחב
    function wrap(c, text, maxW) {
      // שני שמות מחוברים ב-ו׳ נשברים קודם במקום החיבור
      const parts = text.split(/ (?=ו)/);
      if (parts.length > 1) return parts.flatMap(p => wrapWords(c, p, maxW));
      return wrapWords(c, text, maxW);
    }
    function wrapWords(c, text, maxW) {
      const words = text.split(' '), lines = [];
      let line = '';
      for (const w of words) {
        const t = line ? line + ' ' + w : w;
        if (c.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t;
      }
      if (line) lines.push(line);
      return lines;
    }

    // ציור במערכת הצירים של התמונה המקורית
    function paint(c, t) {
      c.drawImage(img, 0, 0, 1320, 880);
      c.direction = 'rtl';
      c.textAlign = 'center';
      c.textBaseline = 'alphabetic';

      // 1. כתובת חרוטה על הקיר, מתחת לשם בית הכנסת
      const cx = 517;
      c.save();
      c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 1.2; c.shadowOffsetY = .8;
      c.fillStyle = t.empty ? 'rgba(34,31,28,.55)' : '#221f1c';
      fit(c, t.k, 700, 'Rubik', 17, 220);
      c.fillText(t.k, cx, 476);
      fit(c, t.n, 800, 'Rubik', 27, 232);
      c.fillText(t.n, cx, 507);
      if (t.e) { fit(c, t.e, 700, 'Rubik', 15, 220); c.fillText(t.e, cx, 530); }
      c.restore();

      // 2. לוח ההקדשה הכהה ליד הדלת, באותיות זהב
      const px = 704, py = 318, pw = 78, ph = 214, pc = px + pw / 2;
      const g = c.createLinearGradient(0, py, 0, py + ph);
      g.addColorStop(0, '#2c241b'); g.addColorStop(1, '#1d1813');
      c.fillStyle = g;
      c.fillRect(px, py, pw, ph);
      const lines = [];
      lines.push({ s: 'בית הכנסת', w: 700, z: 9.5 });
      lines.push({ s: 'נבנה', w: 700, z: 9.5 });
      lines.push({ s: t.k, w: 800, z: 10.5 });
      c.font = '800 12.5px Rubik';
      wrap(c, t.n, pw - 10).forEach(l => lines.push({ s: l, w: 800, z: 12.5, name: true }));
      if (t.e) { c.font = '700 9.5px Rubik'; wrap(c, t.e, pw - 10).forEach(l => lines.push({ s: l, w: 700, z: 9.5 })); }
      if (t.k === 'לעילוי נשמת') lines.push({ s: 'תנצב״ה', w: 700, z: 9.5 });
      let total = lines.reduce((a, l) => a + l.z * 1.55, 0), scale = Math.min(1, (ph - 24) / total);
      let y = py + (ph - total * scale) / 2;
      c.save();
      c.shadowColor = 'rgba(255,200,110,.55)'; c.shadowBlur = 3;
      lines.forEach(l => {
        const z = fit(c, l.s, l.w, 'Rubik', l.z * scale, pw - 8);
        y += l.z * scale * 1.55;
        c.fillStyle = t.empty && l.name ? 'rgba(232,196,120,.6)' : '#E8C478';
        c.fillText(l.s, pc, y - l.z * scale * .4);
      });
      c.restore();
    }

    function render() {
      if (!img.complete || !img.naturalWidth) return;
      const t = texts();
      if (view === 'close') {
        cv.width = 1380; cv.height = 960;
        const k = cv.width / CLOSE.w;
        ctx.setTransform(k, 0, 0, k, -CLOSE.x * k, -CLOSE.y * k);
      } else {
        cv.width = 1980; cv.height = 1320;
        const k = cv.width / 1320;
        ctx.setTransform(k, 0, 0, k, 0, 0);
      }
      ctx.imageSmoothingQuality = 'high';
      paint(ctx, t);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      updateWa(t);
    }

    function updateWa(t) {
      const msg = t.empty
        ? 'שלום הרב, אני מתעניין בהנצחה בבית הכנסת החדש.'
        : `שלום הרב, אני מתעניין בהנצחה בבית הכנסת החדש.\nהנוסח שבחרתי בהדמיה באתר:\n${t.k} ${clean(nameIn.value)}${t.e ? '\n' + t.e : ''}`;
      q('wa').href = 'https://wa.me/972556658332?text=' + encodeURIComponent(msg);
    }

    // תמונה להורדה ולשיתוף: כל המבנה, עם שורת קרדיט
    function makeBlob() {
      const out = document.createElement('canvas');
      out.width = 1980; out.height = 1320 + 90;
      const c = out.getContext('2d'), k = 1980 / 1320;
      c.fillStyle = '#14203A'; c.fillRect(0, 0, out.width, out.height);
      c.setTransform(k, 0, 0, k, 0, 0);
      paint(c, texts());
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.direction = 'rtl'; c.textAlign = 'center'; c.fillStyle = '#EDE6D6'; c.font = '700 34px Heebo';
      c.fillText('הדמיה · בית כנסת החיד״א בת ים · הנצחה בבית הכנסת החדש', out.width / 2, 1320 + 58);
      return new Promise(r => out.toBlob(r, 'image/jpeg', .9));
    }

    q('dl').addEventListener('click', async () => {
      const b = await makeBlob(), a = document.createElement('a');
      a.href = URL.createObjectURL(b); a.download = 'הנצחה-בית-כנסת-החידא.jpg';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    });

    const shareBtn = q('share');
    if (navigator.canShare && navigator.canShare({ files: [new File([''], 'x.jpg', { type: 'image/jpeg' })] })) {
      shareBtn.hidden = false;
      shareBtn.addEventListener('click', async () => {
        const b = await makeBlob(), f = new File([b], 'הנצחה-בית-כנסת-החידא.jpg', { type: 'image/jpeg' });
        try { await navigator.share({ files: [f], title: 'הנצחה בבית כנסת החיד״א', text: 'כך ייראה השם על בית כנסת החיד״א החדש בבת ים' }); } catch (e) { /* המשתמש ביטל */ }
      });
    }

    root.querySelectorAll('.tab').forEach(b => b.addEventListener('click', () => {
      view = b.dataset.view;
      root.querySelectorAll('.tab').forEach(x => x.setAttribute('aria-selected', String(x === b)));
      render();
    }));
    [kind, nameIn, extraIn].forEach(el => el.addEventListener('input', render));
    q('form').addEventListener('submit', e => e.preventDefault());

    img.onload = () => (document.fonts ? Promise.all([document.fonts.load('800 20px Rubik', 'אב'), document.fonts.load('700 20px Rubik', 'אב'), document.fonts.load('700 20px Heebo', 'אב')]).catch(() => {}) : Promise.resolve()).then(render);
    if (img.complete) img.onload();
    });
})();
