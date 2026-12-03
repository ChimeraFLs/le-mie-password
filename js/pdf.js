/*
 * Le mie password - creazione del PDF del quaderno (fogli A4), con la libreria jsPDF.
 * Ogni foglio: intestazione con data e ora, «RISERVATO», «pag. X di Y».
 * Legenda solo sul primo foglio. Password a caselle in gruppi di 4, leggibili in bianco e nero.
 */
(function (root) {
  'use strict';
  const PAGE_W = 210, PAGE_H = 297, ML = 14, MR = 14, CW = PAGE_W - ML - MR;
  const TOP = 31, BOTTOM = 280;                 // area utile per il contenuto (mm)
  const PT = 0.3528;                            // 1 punto tipografico in mm
  const lh = (pt) => pt * PT * 1.28;            // altezza di riga
  const INK = 17, GREY = 70;
  const CELL_W = 7.6, CELL_H = 10, CELL_GAP = 0.6, GROUP_GAP = 2.8, ROW_GAP = 2.2;
  const GROUP_W = 4 * CELL_W + 3 * CELL_GAP;
  const LABELS = { '0': 'zero', 'O': 'lettera', '1': 'uno', 'l': 'elle', 'I': 'i', '|': 'barra', ' ': 'spazio' };

  // Caratteri che il carattere tipografico incorporato sa disegnare (latino e latino esteso).
  function has(ch) {
    const c = ch.codePointAt(0), R = root.LMPPdfFonts.ranges;
    for (let i = 0; i < R.length; i++) if (c >= R[i][0] && c <= R[i][1]) return true;
    return false;
  }
  const code = (ch) => 'U+' + ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0');
  /** Testo normale: i caratteri non disponibili (es. emoji) diventano «?». */
  const clean = (t) => Array.from(String(t)).map((ch) => (ch === '\n' || ch === '\t' || has(ch) ? ch : '?')).join('');

  function kind(ch) {
    if (ch === ' ') return 'SP';
    if (/[0-9]/.test(ch)) return 'D';
    if (ch.toLowerCase() !== ch.toUpperCase()) return ch === ch.toUpperCase() ? 'U' : 'L';
    return 'S';
  }

  function newDoc(title) {
    const { jsPDF } = root.jspdf;
    const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
    const F = root.LMPPdfFonts;
    [['next400', 'Next', 'normal'], ['next700', 'Next', 'bold'], ['mono400', 'Mono', 'normal'], ['mono700', 'Mono', 'bold']].forEach(([k, fam, style]) => {
      doc.addFileToVFS(k + '.ttf', F[k]); doc.addFont(k + '.ttf', fam, style);
    });
    doc.setProperties({ title: title, creator: 'Le mie password', subject: 'Copia di emergenza riservata' });
    doc.setTextColor(INK); doc.setDrawColor(INK);
    return doc;
  }
  function font(doc, fam, style, size, gray) { doc.setFont(fam, style); doc.setFontSize(size); doc.setTextColor(gray == null ? INK : gray); }
  function wrap(doc, text, width, fam, style, size) { font(doc, fam, style, size); return doc.splitTextToSize(clean(text), width); }
  function dashed(doc, on) { if (on) doc.setLineDashPattern([1.1, 0.8], 0); else doc.setLineDashPattern([], 0); }

  // ------------------------------------------------------------------ caselle della password
  function cellsLayout(pw, width) {
    const chars = Array.from(pw || '');
    const groups = Math.ceil(chars.length / 4);
    const perRow = Math.max(1, Math.floor((width + GROUP_GAP) / (GROUP_W + GROUP_GAP)));
    const numbered = groups > 2;
    const tagged = chars.some((c) => LABELS[c] || !has(c));
    const rows = Math.ceil(groups / perRow);
    const rowH = (numbered ? 3.4 : 0) + CELL_H + (tagged ? 3.6 : 0);
    return { chars, groups, perRow, numbered, tagged, rows, rowH, height: chars.length ? rows * rowH + (rows - 1) * ROW_GAP : lh(12) };
  }
  function drawCell(doc, x, y, ch, w, h, size) {
    const k = kind(ch);
    w = w || CELL_W; h = h || CELL_H;
    doc.setDrawColor(INK);
    if (k === 'D') { doc.setFillColor(210, 210, 210); doc.setDrawColor(119); doc.setLineWidth(0.25); doc.roundedRect(x, y, w, h, 0.6, 0.6, 'FD'); }
    else if (k === 'U') { doc.setLineWidth(0.6); doc.roundedRect(x, y, w, h, 0.6, 0.6, 'S'); }
    else if (k === 'S' || k === 'SP') { doc.setLineWidth(0.5); dashed(doc, true); doc.roundedRect(x, y, w, h, 0.6, 0.6, 'S'); dashed(doc, false); }
    else { doc.setDrawColor(119); doc.setLineWidth(0.25); doc.roundedRect(x, y, w, h, 0.6, 0.6, 'S'); }
    doc.setDrawColor(INK);
    if (ch !== ' ') {
      font(doc, 'Mono', 'bold', size || 16);
      doc.text(has(ch) ? ch : '?', x + w / 2, y + h / 2, { align: 'center', baseline: 'middle' });
      if (k === 'U') { doc.setLineWidth(0.45); const half = Math.min(2.3, w * 0.3); doc.line(x + w / 2 - half, y + h - 1.6, x + w / 2 + half, y + h - 1.6); }
    }
  }
  function drawCells(doc, x0, y0, pw, width) {
    const L = cellsLayout(pw, width);
    if (!L.chars.length) { font(doc, 'Next', 'normal', 12); doc.text('—', x0, y0, { baseline: 'top' }); return; }
    for (let g = 0; g < L.groups; g++) {
      const row = Math.floor(g / L.perRow), col = g % L.perRow;
      const gx = x0 + col * (GROUP_W + GROUP_GAP);
      const gy = y0 + row * (L.rowH + ROW_GAP);
      if (L.numbered) { font(doc, 'Next', 'bold', 8); doc.text(String(g + 1), gx + 0.3, gy, { baseline: 'top' }); }
      const cy = gy + (L.numbered ? 3.4 : 0);
      L.chars.slice(g * 4, g * 4 + 4).forEach((ch, k) => {
        const cx = gx + k * (CELL_W + CELL_GAP);
        drawCell(doc, cx, cy, ch);
        const lab = has(ch) ? LABELS[ch] : code(ch);
        if (lab) { font(doc, 'Next', 'bold', has(ch) ? 7.5 : 6); doc.text(lab, cx + CELL_W / 2, cy + CELL_H + 0.6, { align: 'center', baseline: 'top' }); }
      });
    }
  }

  // ------------------------------------------------------------------ blocchi
  const LABEL_W = 30, PAD = 3.6, COL_GAP = 3;
  const VAL_X = ML + PAD + LABEL_W + COL_GAP, VAL_W = CW - 2 * PAD - LABEL_W - COL_GAP;

  function entryBlock(e, pins) {
    const rows = [];
    const t = (label, value, mono) => rows.push({ label, type: 'text', value, mono });
    const c = (label, value) => rows.push({ label, type: 'cells', value });
    const note = (label, value) => rows.push({ label, type: 'note', value });
    if (e.kind === 'pin') {
      if (pins) c('Codice', e.password); else note('Codice', 'non stampato (scelta fatta al momento della stampa)');
    } else {
      if (e.url) t('Sito', e.url.replace(/^https?:\/\//i, '').replace(/\/$/, ''));
      if (e.username) t('Nome utente', e.username, true);
      if (e.email) t('E-mail', e.email, true);
      c('Password', e.password);
      if (e.pin) { if (pins) c('PIN', e.pin); else note('PIN', 'non stampato'); }
    }
    if (e.notes) t('Note', e.notes);
    return {
      measure(doc) {
        this.tl = wrap(doc, e.title, CW - 2 * PAD, 'Next', 'bold', 15);
        let h = PAD + this.tl.length * lh(15) + 1.6;
        rows.forEach((r, i) => {
          if (r.type === 'cells') r.h = cellsLayout(r.value, VAL_W).height;
          else {
            const size = r.mono ? 13 : (r.type === 'note' ? 11 : 12.5);
            r.lines = wrap(doc, r.value, VAL_W, r.mono ? 'Mono' : 'Next', 'normal', size);
            if (r.lines.length > 30) { r.lines = r.lines.slice(0, 30); r.lines.push('(continua nell\'app)'); }
            r.size = size; r.h = r.lines.length * lh(size);
          }
          h += r.h + (i < rows.length - 1 ? 2.6 : 0);
        });
        this.h = h + PAD; return this.h + 3.5;
      },
      draw(doc, y) {
        doc.setLineWidth(0.4); doc.setDrawColor(INK); doc.roundedRect(ML, y, CW, this.h, 1.4, 1.4, 'S');
        font(doc, 'Next', 'bold', 15); this.tl.forEach((ln, i) => doc.text(ln, ML + PAD, y + PAD + i * lh(15), { baseline: 'top' }));
        let ry = y + PAD + this.tl.length * lh(15) + 1.6;
        rows.forEach((r) => {
          font(doc, 'Next', 'normal', 10, GREY);
          doc.text(r.label, ML + PAD, ry + (r.type === 'cells' ? 3.5 : 0.4), { baseline: 'top' });
          if (r.type === 'cells') drawCells(doc, VAL_X, ry, r.value, VAL_W);
          else {
            font(doc, r.mono ? 'Mono' : 'Next', 'normal', r.size, r.type === 'note' ? GREY : INK);
            r.lines.forEach((ln, i) => doc.text(ln, VAL_X, ry + i * lh(r.size), { baseline: 'top' }));
          }
          ry += r.h + 2.6;
        });
      }
    };
  }

  function legendBlock() {
    const items = [['A', 'maiuscola: riquadro spesso e sottolineata'], ['a', 'minuscola'], ['7', 'numero: fondo grigio'], ['!', 'simbolo: riquadro tratteggiato']];
    const text = 'I caratteri sono divisi in gruppi di 4 (numerati se la password è lunga): ricopiali un gruppo alla volta. Sotto i caratteri che si confondono c\'è scritto cosa sono.';
    return {
      measure(doc) {
        font(doc, 'Next', 'normal', 10);
        let x = 0, rowsN = 1;
        this.pos = items.map(([, label]) => {
          const w = 6.5 + 2 + doc.getTextWidth(label) + 6;
          if (x + w > CW - 8 && x > 0) { rowsN++; x = 0; }
          const p = { x, row: rowsN - 1 }; x += w; return p;
        });
        this.lines = wrap(doc, text, CW - 8, 'Next', 'normal', 10);
        this.rowsN = rowsN;
        this.h = 3 + lh(10.5) + 1.5 + rowsN * 10 + this.lines.length * lh(10) + 3;
        return this.h + 4;
      },
      draw(doc, y) {
        doc.setLineWidth(0.25); doc.setDrawColor(136); doc.roundedRect(ML, y, CW, this.h, 1.2, 1.2, 'S');
        font(doc, 'Next', 'bold', 10.5); doc.text('Come leggere le password', ML + 4, y + 3, { baseline: 'top' });
        const top = y + 3 + lh(10.5) + 1.5;
        items.forEach(([ch, label], i) => {
          const p = this.pos[i]; const x = ML + 4 + p.x, yy = top + p.row * 10;
          drawCell(doc, x, yy, ch, 6.5, 8.5, 13);
          font(doc, 'Next', 'normal', 10); doc.text(label, x + 8.5, yy + 4.25, { baseline: 'middle' });
        });
        font(doc, 'Next', 'normal', 10, 51);
        const ty = top + this.rowsN * 10;
        this.lines.forEach((ln, i) => doc.text(ln, ML + 4, ty + i * lh(10), { baseline: 'top' }));
      }
    };
  }
  function sectionBlock(name) {
    return {
      keepWithNext: true,
      measure() { return lh(18) + 3; },
      draw(doc, y) { font(doc, 'Next', 'bold', 18); doc.text(clean(name), ML, y + 0.5, { baseline: 'top' }); }
    };
  }
  function writeBlock() {
    return {
      measure(doc) { this.lines = wrap(doc, 'Hai cambiato una password? Scrivila qui e aggiornala nell\'app appena puoi.', CW - 8, 'Next', 'bold', 11); this.h = 4 + this.lines.length * lh(11) + 2 * 9 + 3; return this.h + 2; },
      draw(doc, y) {
        doc.setLineWidth(0.35); doc.setDrawColor(85); dashed(doc, true); doc.roundedRect(ML, y, CW, this.h, 1.2, 1.2, 'S'); dashed(doc, false);
        font(doc, 'Next', 'bold', 11); this.lines.forEach((ln, i) => doc.text(ln, ML + 4, y + 4 + i * lh(11), { baseline: 'top' }));
        let ly = y + 4 + this.lines.length * lh(11) + 7;
        for (let i = 0; i < 2; i++, ly += 9) {
          font(doc, 'Next', 'normal', 11, 51);
          doc.text('Servizio', ML + 4, ly, { baseline: 'bottom' });
          const w1 = doc.getTextWidth('Servizio') + 2; const nx = ML + 4 + w1 + 52;
          doc.setDrawColor(85); doc.setLineWidth(0.25); doc.line(ML + 4 + w1, ly, nx - 3, ly);
          doc.text('Nuova password', nx, ly, { baseline: 'bottom' });
          const w2 = doc.getTextWidth('Nuova password') + 2; doc.line(nx + w2, ly, PAGE_W - MR - 4, ly);
        }
      }
    };
  }

  // ------------------------------------------------------------------ fogli
  function header(doc, opts) {
    font(doc, 'Next', 'bold', 11); doc.text(clean(opts.heading), ML, 12, { baseline: 'top' });
    font(doc, 'Next', 'normal', 10, 51); doc.text('Stampato il ' + opts.stamp + (opts.info ? ' · ' + opts.info : ''), ML, 12 + lh(11) + 0.6, { baseline: 'top' });
    font(doc, 'Next', 'bold', 10); const w = doc.getTextWidth('RISERVATO') + 5;
    doc.setLineWidth(0.5); doc.setDrawColor(INK); doc.roundedRect(PAGE_W - MR - w, 14.2, w, 6.4, 0.6, 0.6, 'S');
    doc.text('RISERVATO', PAGE_W - MR - w / 2, 17.4, { align: 'center', baseline: 'middle' });
    doc.setLineWidth(0.6); doc.line(ML, 24.5, PAGE_W - MR, 24.5);
  }
  function footer(doc, opts, i, n) {
    doc.setDrawColor(153); doc.setLineWidth(0.25); doc.line(ML, 284, PAGE_W - MR, 284);
    font(doc, 'Next', 'normal', 9.5, 51); doc.text(opts.foot, ML, 286, { baseline: 'top', maxWidth: CW - 30 });
    font(doc, 'Next', 'bold', 12); doc.text('pag. ' + i + ' di ' + n, PAGE_W - MR, 286, { align: 'right', baseline: 'top' });
  }
  function layout(doc, blocks, opts) {
    const hs = blocks.map((b) => b.measure(doc));
    const avail = BOTTOM - TOP;
    const pages = [[]]; let used = 0;
    blocks.forEach((b, i) => {
      const need = hs[i] + (b.keepWithNext && i + 1 < blocks.length ? hs[i + 1] : 0);
      if (pages[pages.length - 1].length && used + need > avail) { pages.push([]); used = 0; }
      pages[pages.length - 1].push(i); used += hs[i];
    });
    pages.forEach((pg, pi) => {
      if (pi > 0) doc.addPage();
      header(doc, opts);
      let y = TOP;
      pg.forEach((i) => { blocks[i].draw(doc, y); y += hs[i]; });
      footer(doc, opts, pi + 1, pages.length);
    });
    return pages.length;
  }

  /** Quaderno: list = voci da stampare; cats = ordine delle sezioni. Restituisce { blob, pages }. */
  function notebook(opts) {
    const doc = newDoc(opts.title);
    const byCat = {}; opts.list.forEach((e) => { (byCat[e.category] = byCat[e.category] || []).push(e); });
    const cats = opts.categories.filter((c) => byCat[c]).concat(Object.keys(byCat).filter((c) => opts.categories.indexOf(c) < 0));
    const blocks = [legendBlock()];
    cats.forEach((c) => {
      blocks.push(sectionBlock(c));
      byCat[c].slice().sort((a, b) => a.title.localeCompare(b.title, 'it')).forEach((e) => blocks.push(entryBlock(e, opts.pins)));
    });
    blocks.push(writeBlock());
    const pages = layout(doc, blocks, {
      heading: 'IL QUADERNO DELLE PASSWORD' + (opts.owner ? ' DI ' + opts.owner.toUpperCase() : ''),
      stamp: opts.stamp, info: opts.list.length + (opts.list.length === 1 ? ' voce' : ' voci') + (opts.pins ? '' : ' · PIN non stampati'),
      foot: 'Copia di emergenza: custodiscila come i contanti. Non sostituisce la copia di sicurezza digitale.'
    });
    return { blob: doc.output('blob'), pages: pages };
  }

  /** Foglio di emergenza: caselle vuote per scrivere a mano la password principale. */
  function emergency(opts) {
    const doc = newDoc(opts.title);
    const para = (text, bold) => ({
      measure(d) { this.lines = wrap(d, text, CW, 'Next', 'normal', 12.5); return this.lines.length * lh(12.5) + 3; },
      draw(d, y) { font(d, 'Next', 'normal', 12.5); this.lines.forEach((ln, i) => d.text(ln, ML, y + i * lh(12.5), { baseline: 'top' })); }
    });
    const blocks = [
      { measure() { return lh(22) + 4; }, draw(d, y) { font(d, 'Next', 'bold', 22); d.text('Foglio di emergenza', ML, y, { baseline: 'top' }); } },
      para('Questo foglio serve se dimentichi la password principale dell\'app «Le mie password». Scrivila a mano, una lettera per casella, in modo chiaro (maiuscole e minuscole come le usi).'),
      { measure() { return 2 * 12 + 2 + 8; }, draw(d, y) {
        d.setDrawColor(85); d.setLineWidth(0.3);
        for (let r = 0; r < 2; r++) for (let c = 0; c < 16; c++) d.rect(ML + c * (9 + 0.7), y + r * 13, 9, 12, 'S');
      } },
      para('Dove si trova l\'app: ' + opts.address),
      { measure() { return lh(12.5) + 2 * 11 + 6; }, draw(d, y) {
        font(d, 'Next', 'bold', 12.5); d.text('Dove sono le copie di sicurezza (chiavetta, Google Drive, e-mail…):', ML, y, { baseline: 'top' });
        d.setDrawColor(85); d.setLineWidth(0.25); d.line(ML, y + lh(12.5) + 10, PAGE_W - MR, y + lh(12.5) + 10); d.line(ML, y + lh(12.5) + 21, PAGE_W - MR, y + lh(12.5) + 21);
      } },
      para('Se il telefono si rompe: apri l\'app su un nuovo dispositivo, tocca «Ho già una copia: RIPRISTINA», scegli il file della copia e scrivi la password principale.'),
      para('Se l\'app non fosse più disponibile: il file della copia si apre gratis con KeePassXC (computer), KeePassDX (Android) o KeePassium (iPhone), usando la stessa password principale.'),
      para('Data: ______________________')
    ];
    const pages = layout(doc, blocks, { heading: 'LE MIE PASSWORD · FOGLIO DI EMERGENZA', stamp: opts.stamp, info: '',
      foot: 'Conserva questo foglio con i documenti importanti, oppure in una busta chiusa presso una persona di fiducia.' });
    return { blob: doc.output('blob'), pages: pages };
  }

  root.LMPPdf = { notebook, emergency };
})(typeof self !== 'undefined' ? self : this);
