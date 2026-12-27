/* Suivi lettre par lettre : découpe des mots, dessin et phonétique de chaque lettre.
   Une lettre écrite mais muette à cet endroit n’a pas de moment : elle reste pâle. */
(function (g) {
  const B = '\u0621-\u063a\u0641-\u064a\u0671', UNE = new RegExp(`(?:[${B}]|\u0640(?=[\u064b-\u0651]*\u0654))(?:(?!\u0640[\u064b-\u0651]*\u0654)[^${B}])*`, 'g');
  const lettres = w => { const x = w.match(UNE) || []; const k = x.length ? w.indexOf(x[0]) : 0; if (k > 0) x[0] = w.slice(0, k) + x[0]; return x; };
  const AB = Array.from({ length: 91 }, (_, i) => String.fromCharCode(35 + i)).filter(c => c !== '\\'), IX = Object.fromEntries(AB.map((c, i) => [c, i]));
  /* '!' : muette ; un signe : écart de 0 à 1,8 s, par pas de 20 ms ; espace + deux signes : écart plus long */
  const moments = s => { const T = []; let p = 0; for (let i = 0; i < s.length; i++) { if (s[i] === '!') { T.push(null); continue; } if (s[i] === ' ') { p += IX[s[i + 1]] * 90 + IX[s[i + 2]]; i += 2; } else p += IX[s[i]]; T.push(p / 50); } return T; };
  /* Verset → [moments, reprises]. Reprise : l’imam redit un passage ; « ~ », rang de la lettre (deux signes), moment */
  const verset = s => { const [a, ...b] = s.split('~'); return [moments(a), b.map(x => [IX[x[0]] * 90 + IX[x[1]], moments(x.slice(2))[0]]).filter(x => x[1] !== null)]; };
  /* Mot → { v : cadre, k : tracés de chaque lettre } */
  const dessin = (D, w, n) => { const s = D.m[w.replace(/[۞۩]/g, '')]; if (!s) return null; const K = Array.from({ length: n }, () => ''); let x = 0, a = 0, b = 0; for (let i = 0; i < s.length; i += 3) { const [q, dx, dy, av] = D.p[IX[s[i]] * 90 + IX[s[i + 1]]], [d, l, r] = D.g[q], X = x + dx * 4; if (d) { K[IX[s[i + 2]]] += `<path d="${d}" transform="translate(${X} ${-dy * 4})"/>`; a = Math.min(a, X + l); b = Math.max(b, X + r); } x += av * 4; } b = Math.max(b, x); return { v: [a - 20, -1340, b - a + 40, 2230], k: K }; };
  const C = { 'ب': 'b', 'ت': 't', 'ث': 'th', 'ج': 'j', 'ح': 'ḥ', 'خ': 'kh', 'د': 'd', 'ذ': 'dh', 'ر': 'r', 'ز': 'z', 'س': 's', 'ش': 'ch', 'ص': 'ṣ', 'ض': 'ḍ', 'ط': 'ṭ', 'ظ': 'ẓ', 'ع': 'ʿ', 'غ': 'gh', 'ف': 'f', 'ق': 'q', 'ك': 'k', 'ل': 'l', 'م': 'm', 'ن': 'n', 'ه': 'h', 'و': 'w', 'ي': 'y', 'ى': 'y', 'ة': 't', 'ا': '’' };
  const V = { '\u064e': 'a', '\u064f': 'ou', '\u0650': 'i', '\u064b': 'an', '\u064c': 'oun', '\u064d': 'in' }, NOM = { 'ا': 'alif', 'ل': 'lâm', 'م': 'mîm', 'ص': 'ṣâd', 'ر': 'râ', 'ك': 'kâf', 'ه': 'hâ', 'ي': 'yâ', 'ع': 'ʿayn', 'ط': 'ṭâ', 'س': 'sîn', 'ح': 'ḥâ', 'ق': 'qâf', 'ن': 'noûn' };
  const corps = l => l.replace(new RegExp(`^[^${B}\u0640]+`), ''), faible = l => /^[اويى]/.test(l) && !/[\u064b-\u0652\u0654]/.test(l);
  /* Ce que l’on entend pour chaque lettre, à la récitation liée ; fin de verset : dernière voyelle non prononcée */
  function sons(L, T) {
    const O = L.map((ls, i) => {
      const w = ls.join(''); if (i === 0 && !/[\u064b-\u0650\u0652\u0670]/.test(w)) return ls.map((l, k) => (k ? '-' : '') + (NOM[corps(l)[0]] || ''));
      const allah = /^[وفبتأ]*ٱ?للهم?$/.test(w.replace(new RegExp(`[^${B}]`, 'g'), ''));
      return ls.map((l0, k) => {
        const l = corps(l0), c = l[0], m = l.slice(1), t = T[i][k], nx = ls[k + 1] && corps(ls[k + 1]), tn = T[i][k + 1], der = i === L.length - 1 && k === ls.length - 1, avd = i === L.length - 1 && k === ls.length - 2; if (t === null) return '';
        if (c === 'ٱ') { if (nx && nx[0] === 'ل' && !/^ٱلْ?تَ?قَ/.test(w)) return 'a'; const s = ls[k + 2] && corps(ls[k + 2]); return s && s.includes('\u064f') && !/^ٱ(?:سْمُ|بْنُ|مْرُؤ|مْشُ|قْضُ|بْنُو|ئْتُ|مْضُ)/.test(w) ? 'ou' : 'i'; }
        if (faible(l)) { if (m.includes('\u0670')) return 'â'; const p = k ? corps(ls[k - 1]) : ''; if (c === 'ا' || /[\u064e\u064b]/.test(p)) return 'â'; return c === 'و' ? 'oû' : 'î'; }
        let q = /[أإؤئء\u0640]/.test(c) || c === 'ا' && m.includes('\u0654') ? (k ? '’' : '') : c === 'ة' && der ? 'h' : C[c] || ''; if (m.includes('\u0651') && k && !(allah && c === 'ل' && corps(ls[k - 1])[0] === 'ل' && !/[\u064e-\u0650]/.test(ls[k - 1]))) q += q;
        let v = [...m].map(x => V[x]).find(Boolean) || ''; const lg = m.includes('\u0670') || allah && c === 'ل' && m.includes('\u0651'), sv = nx && faible(nx) && tn !== null;
        if (lg) v = 'â'; else if (m.includes('\u06e5')) v = der ? '' : 'oû'; else if (/[\u06e6\u06e7]/.test(m)) v = der ? '' : 'î'; else if (sv && v === 'an') v = ''; else if (sv && v && !(v === 'a' && nx[0] === 'و' && !nx.includes('\u0670'))) v = ''; else if (der) v = '';
        return q + v + (m.includes('\u0654') && !/[أإؤئءا\u0640]/.test(c) ? '’' : '');
      });
    }); return O;
  }
  g.SUIVI = { lettres, moments, verset, dessin, sons }; if (typeof module !== 'undefined') module.exports = g.SUIVI;
})(typeof window !== 'undefined' ? window : globalThis);
