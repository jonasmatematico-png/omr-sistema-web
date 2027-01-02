// ========================================================================
// 🎨 ILUSTRAÇÃO.JS — Motor de SVGs Paramétricos (OMR 2.0)
// Guardião: Chat parceiro OMR · Construtor: Jonas + Especialista
// Contrato: prefixo il_; CSS escopado; não toca em v12/menu/ia
// ========================================================================
(function () {
  'use strict';
  if (window.OMRIlustracao) return; // Evita dupla carga

  // ---------- Utilitários internos ----------
  function il_esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function il_ink(pb) { return pb ? '#333' : '#20263a'; }
  function il_hatch(angle, color) {
    const id = 'ilh_' + Math.random().toString(36).slice(2, 9);
    const rot = angle === 0 ? '' : ` patternTransform="rotate(${angle})"`;
    return {
      def: `<pattern id="${id}" width="6" height="6" patternUnits="userSpaceOnUse"${rot}><rect width="6" height="6" fill="#f1f1f1"/><path d="M0 3 H6" stroke="${color || '#444'}" stroke-width="1.6"/></pattern>`,
      url: `url(#${id})`
    };
  }
  function il_shade(pb, angle) {
    if (!pb) return null;
    return il_hatch(angle == null ? 45 : angle, '#555');
  }

  // ---------- Paleta ----------
  const IL_CHART = ['#00bfa5', '#ffc247', '#ff5d5d', '#4da3ff', '#b388ff', '#3ddc84'];
  const IL_NOTE_COL = { 2: '#3b82c4', 5: '#8e6bbf', 10: '#c94f4f', 20: '#d9a53a', 50: '#b08968', 100: '#4aa8a0' };

  // ---------- BIBLIOTECA DE SVGs ----------
  const IL = {
    none: { label: '— Sem ilustração —', fields: [], def: () => ({}), svg: () => '' },
    
    pizza: {
      label: '🍕 Fração · pizza',
      fields: [{ k: 'n', l: 'Pintadas', t: 'number', min: 0, max: 12 }, { k: 'd', l: 'Fatias', t: 'number', min: 2, max: 12 }],
      def: () => ({ n: 3, d: 8 }),
      svg(p, pb) {
        const d = Math.max(2, Math.min(12, p.d | 0)), n = Math.max(0, Math.min(d, p.n | 0)), r = 52;
        let defs = '', out = '';
        const sh = il_shade(pb, 45); if (sh) defs += sh.def;
        for (let i = 0; i < d; i++) {
          const a0 = i / d * 2 * Math.PI - Math.PI / 2, a1 = (i + 1) / d * 2 * Math.PI - Math.PI / 2;
          const x0 = (r * Math.cos(a0)).toFixed(2), y0 = (r * Math.sin(a0)).toFixed(2);
          const x1 = (r * Math.cos(a1)).toFixed(2), y1 = (r * Math.sin(a1)).toFixed(2);
          const la = (a1 - a0) > Math.PI ? 1 : 0;
          const fill = i < n ? (pb ? sh.url : '#00bfa5') : (pb ? '#fff' : '#fdfcf7');
          out += `<path d="M0 0 L${x0} ${y0} A${r} ${r} 0 ${la} 1 ${x1} ${y1} Z" fill="${fill}" stroke="${il_ink(pb)}" stroke-width="1.6"/>`;
        }
        return `<svg viewBox="-58 -58 116 116" xmlns="http://www.w3.org/2000/svg"><defs>${defs}</defs>${out}<circle r="${r}" fill="none" stroke="${il_ink(pb)}" stroke-width="2.4"/></svg>`;
      }
    },

    barra: {
      label: '🍫 Fração · barra',
      fields: [{ k: 'n', l: 'Pintadas', t: 'number', min: 0, max: 12 }, { k: 'd', l: 'Partes', t: 'number', min: 2, max: 12 }],
      def: () => ({ n: 2, d: 5 }),
      svg(p, pb) {
        const d = Math.max(2, Math.min(12, p.d | 0)), n = Math.max(0, Math.min(d, p.n | 0)), W = 190, H = 38, cw = W / d;
        let defs = '', out = '';
        const sh = il_shade(pb, -45); if (sh) defs += sh.def;
        for (let i = 0; i < d; i++) {
          const fill = i < n ? (pb ? sh.url : '#ffc247') : (pb ? '#fff' : '#fdfcf7');
          out += `<rect x="${(i * cw).toFixed(2)}" y="0" width="${cw.toFixed(2)}" height="${H}" fill="${fill}" stroke="${il_ink(pb)}" stroke-width="1.5"/>`;
        }
        return `<svg viewBox="-3 -3 ${W + 6} ${H + 6}" xmlns="http://www.w3.org/2000/svg"><defs>${defs}</defs>${out}<rect width="${W}" height="${H}" fill="none" stroke="${il_ink(pb)}" stroke-width="2.4"/></svg>`;
      }
    },

    reta: {
      label: '📏 Reta numérica',
      fields: [{ k: 'a', l: 'Início', t: 'number' }, { k: 'b', l: 'Fim', t: 'number' }, { k: 's', l: 'Passo', t: 'number', min: 1 }, { k: 'm', l: 'Destacar', t: 'number' }],
      def: () => ({ a: 0, b: 10, s: 1, m: 7 }),
      svg(p, pb) {
        let a = +p.a || 0, b = +p.b || 10; if (b <= a) b = a + 10;
        let s = Math.max(1, +p.s || 1); if ((b - a) / s > 24) s = Math.ceil((b - a) / 24);
        const X = v => 26 + (v - a) / (b - a) * 288, Y = 46;
        let out = `<line x1="12" y1="${Y}" x2="328" y2="${Y}" stroke="${il_ink(pb)}" stroke-width="2"/>
          <path d="M328 ${Y} l-8 -4 v8 Z" fill="${il_ink(pb)}"/><path d="M12 ${Y} l8 -4 v8 Z" fill="${il_ink(pb)}"/>`;
        for (let v = a; v <= b + 1e-9; v += s) {
          const x = X(v).toFixed(1);
          out += `<line x1="${x}" y1="${Y - 5}" x2="${x}" y2="${Y + 5}" stroke="${il_ink(pb)}" stroke-width="1.8"/>
          <text x="${x}" y="${Y + 20}" text-anchor="middle" font-size="11" font-family="Arial" fill="${il_ink(pb)}">${v}</text>`;
        }
        const m = +p.m;
        if (!isNaN(m) && m >= a && m <= b) {
          const x = X(m).toFixed(1); const col = pb ? '#000' : '#e04848';
          out += `<circle cx="${x}" cy="${Y}" r="5.5" fill="${col}"/><text x="${x}" y="${Y - 13}" text-anchor="middle" font-size="13" font-weight="bold" font-family="Arial" fill="${col}">${m}</text>`;
        }
        return `<svg viewBox="0 0 340 74" xmlns="http://www.w3.org/2000/svg">${out}</svg>`;
      }
    },

    relogio: {
      label: '🕐 Relógio analógico',
      fields: [{ k: 'h', l: 'Hora', t: 'number', min: 0, max: 12 }, { k: 'm', l: 'Minuto', t: 'number', min: 0, max: 55, step: 5 }],
      def: () => ({ h: 7, m: 15 }),
      svg(p, pb) {
        const h = (+p.h || 0) % 12, m = Math.max(0, Math.min(59, +p.m || 0));
        let out = `<circle r="62" fill="#fff" stroke="${il_ink(pb)}" stroke-width="3"/>`;
        for (let i = 0; i < 60; i++) {
          const a = i * 6 * Math.PI / 180, maj = i % 5 === 0, r1 = maj ? 52 : 56, r2 = 60;
          out += `<line x1="${(r1 * Math.sin(a)).toFixed(1)}" y1="${(-r1 * Math.cos(a)).toFixed(1)}" x2="${(r2 * Math.sin(a)).toFixed(1)}" y2="${(-r2 * Math.cos(a)).toFixed(1)}" stroke="${il_ink(pb)}" stroke-width="${maj ? 2.4 : 1}"/>`;
        }
        for (let n = 1; n <= 12; n++) {
          const a = n * 30 * Math.PI / 180;
          out += `<text x="${(43 * Math.sin(a)).toFixed(1)}" y="${(-43 * Math.cos(a) + 4.5).toFixed(1)}" text-anchor="middle" font-size="13" font-weight="bold" font-family="Arial" fill="${il_ink(pb)}">${n}</text>`;
        }
        const ha = h * 30 + m * .5, ma = m * 6;
        const hcol = pb ? '#222' : '#20263a', mcol = pb ? '#444' : '#7c4dff';
        out += `<line x1="0" y1="7" x2="0" y2="-30" stroke="${hcol}" stroke-width="5.5" stroke-linecap="round" transform="rotate(${ha})"/>
          <line x1="0" y1="9" x2="0" y2="-47" stroke="${mcol}" stroke-width="3.4" stroke-linecap="round" transform="rotate(${ma})"/>
          <circle r="4.2" fill="${pb ? '#222' : '#ffc247'}" stroke="${il_ink(pb)}" stroke-width="1.4"/>`;
        return `<svg viewBox="-68 -68 136 136" xmlns="http://www.w3.org/2000/svg">${out}</svg>`;
      }
    },

    dinheiro: {
      label: '💵 Dinheiro (R$)',
      fields: [{ k: 'vals', l: 'Valores (vírgula)', t: 'text' }],
      def: () => ({ vals: '20, 10, 5, 1, 0.50' }),
      svg(p, pb) {
        const vals = String(p.vals || '').split(/[,;\s]+/).map(x => parseFloat(x.replace(',', '.'))).filter(v => v > 0).slice(0, 12);
        if (!vals.length) return '';
        const NW = 78, NH = 40, CR = 19, GAP = 9, MAXW = 310;
        let x = 0, y = 0, rowH = 0, defs = '', out = ''; const shs = {};
        vals.forEach((v, i) => {
          const isNote = v >= 2; const w = isNote ? NW : CR * 2, h = isNote ? NH : CR * 2;
          if (x + w > MAXW) { x = 0; y += rowH + GAP; rowH = 0; }
          rowH = Math.max(rowH, h);
          if (isNote) {
            const base = IL_NOTE_COL[v] || '#8a93a6'; let fill = base, tc = '#fff';
            if (pb) { const ang = [45, -45, 0, 90][i % 4]; if (!shs[ang]) shs[ang] = il_hatch(ang, '#666'); defs += shs[ang].def; fill = shs[ang].url; tc = '#222'; }
            out += `<g transform="translate(${x},${y})"><rect width="${NW}" height="${NH}" rx="5" fill="${fill}" stroke="${pb ? '#444' : 'rgba(0,0,0,.35)'}" stroke-width="1.6"/>
              <text x="8" y="15" font-size="8.5" font-weight="bold" font-family="Arial" fill="${tc}">R$</text>
              <text x="${NW / 2}" y="${NH / 2 + 7}" text-anchor="middle" font-size="19" font-weight="bold" font-family="Arial" fill="${tc}">${v}</text></g>`;
          } else {
            let fill = v === 1 ? '#e8c56a' : (v === 0.5 ? '#cfd4da' : '#d29a6b');
            if (pb) { if (!shs.c) shs.c = il_hatch(0, '#777'); defs += shs.c.def; fill = shs.c.url; }
            out += `<g transform="translate(${x},${y})"><circle cx="${CR}" cy="${CR}" r="${CR - 1.5}" fill="${fill}" stroke="${pb ? '#444' : '#7a6a3a'}" stroke-width="1.8"/>
              <text x="${CR}" y="${CR + 4}" text-anchor="middle" font-size="10.5" font-weight="bold" font-family="Arial" fill="#333">${String(v).replace('.', ',')}</text></g>`;
          }
          x += w + GAP;
        });
        return `<svg viewBox="0 0 ${MAXW} ${y + rowH + 4}" xmlns="http://www.w3.org/2000/svg"><defs>${defs}</defs>${out}</svg>`;
      }
    },

    malha: {
      label: '▦ Malha · área e perímetro',
      fields: [{ k: 'w', l: 'Largura', t: 'number', min: 1, max: 10 }, { k: 'h', l: 'Altura', t: 'number', min: 1, max: 7 }],
      def: () => ({ w: 4, h: 3 }),
      svg(p, pb) {
        const C = 16, cols = 10, rows = 7, w = Math.max(1, Math.min(cols, p.w | 0)), h = Math.max(1, Math.min(rows, p.h | 0));
        const W = cols * C, H = rows * C; const sh = il_shade(pb, -45); const defs = sh ? `<defs>${sh.def}</defs>` : '';
        let out = '';
        out += `<rect x="${C}" y="${(rows - h) * C}" width="${w * C}" height="${h * C}" fill="${pb ? sh.url : 'rgba(255,194,71,.5)'}" stroke="${pb ? '#000' : '#d98f00'}" stroke-width="2.6"/>`;
        for (let i = 0; i <= cols; i++) out += `<line x1="${i * C}" y1="0" x2="${i * C}" y2="${H}" stroke="${pb ? '#999' : '#9db9d6'}" stroke-width="1"/>`;
        for (let j = 0; j <= rows; j++) out += `<line x1="0" y1="${j * C}" x2="${W}" y2="${j * C}" stroke="${pb ? '#999' : '#9db9d6'}" stroke-width="1"/>`;
        out += `<text x="${C + w * C / 2}" y="${H + 15}" text-anchor="middle" font-size="11.5" font-weight="bold" font-family="Arial" fill="${il_ink(pb)}">${w} cm</text>
          <text x="${C - 6}" y="${(rows - h) * C + h * C / 2 + 4}" text-anchor="end" font-size="11.5" font-weight="bold" font-family="Arial" fill="${il_ink(pb)}">${h} cm</text>`;
        return `<svg viewBox="-26 -4 ${W + 32} ${H + 24}" xmlns="http://www.w3.org/2000/svg">${defs}${out}</svg>`;
      }
    }
  };

  // ---------- API PÚBLICA ----------
  window.OMRIlustracao = {
    // Lista os tipos disponíveis (para selects)
    getTipos: function () {
      return Object.keys(IL).map(k => ({ id: k, label: IL[k].label }));
    },
    // Retorna os campos de parâmetro de um tipo (para montar inputs)
    getCampos: function (tipo) {
      return IL[tipo] ? IL[tipo].fields : [];
    },
    // Renderiza o SVG. `params` é o objeto de parâmetros, `pb` é booleano (preto e branco)
    renderizar: function (tipo, params, pb) {
      if (!IL[tipo] || !IL[tipo].svg) return '';
      const p = params || (IL[tipo].def ? IL[tipo].def() : {});
      return IL[tipo].svg(p, !!pb);
    },
    // Retorna os parâmetros padrão de um tipo
    getPadrao: function (tipo) {
      return IL[tipo] && IL[tipo].def ? IL[tipo].def() : {};
    }
  };

  console.log('🎨 [ILUSTRAÇÃO] Motor carregado! Tipos:', Object.keys(IL).length);
})();