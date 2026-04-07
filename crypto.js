/* ════════════════════════════════════════════════════════════════
   CRIPTOGRAFÍA MATRICIAL — Multiplicación Matricial Convencional
   Sin aritmética modular. Case-sensitive. Fracciones exactas.
   Resultado principal: MATRIZ CIFRADA NUMÉRICA.
   ════════════════════════════════════════════════════════════════ */

/* ── Tab switching (módulos principales) ── */
document.querySelectorAll('.module-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.module-tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    document.querySelectorAll('.app-module').forEach(m => m.style.display = 'none');
    const target = document.getElementById(tab.dataset.target);
    if (target) target.style.display = 'block';
    const symCtrl = document.getElementById('symmetryHeaderControls');
    if (symCtrl) symCtrl.style.display = tab.dataset.target === 'moduleSymmetry' ? '' : 'none';
  });
});

/* ══════════════════════════════════════════════════════════════ */
const Hill = {

  n: 2,
  K: [],
  alphabet: {},
  invAlphabet: {},
  lastCipherMatrix: null,
  decryptCols: 2,
  decryptGrid: [],  // N×cols grid values

  /* ════════════════════════════════════════
     FRACCIÓN EXACTA
     ════════════════════════════════════════ */
  Frac: {
    create(num, den) {
      if (den === 0) return { n: 0, d: 1 };
      if (den < 0) { num = -num; den = -den; }
      const g = Hill._gcd(Math.abs(num), Math.abs(den));
      return { n: num / g, d: den / g };
    },
    fromInt(v) { return { n: v, d: 1 }; },
    add(a, b) { return Hill.Frac.create(a.n * b.d + b.n * a.d, a.d * b.d); },
    mul(a, b) { return Hill.Frac.create(a.n * b.n, a.d * b.d); },
    sub(a, b) { return Hill.Frac.create(a.n * b.d - b.n * a.d, a.d * b.d); },
    div(a, b) { return Hill.Frac.create(a.n * b.d, a.d * b.n); },
    neg(a) { return { n: -a.n, d: a.d }; },
    isZero(f) { return f.n === 0; },
    isOne(f) { return f.n === 1 && f.d === 1; },
    eq(a, b) { return a.n * b.d === b.n * a.d; },
    toStr(f) {
      if (f.d === 1) return `${f.n}`;
      return `${f.n}/${f.d}`;
    },
    toHTML(f) {
      if (f.d === 1) return `${f.n}`;
      return `<sup>${f.n}</sup>&frasl;<sub>${f.d}</sub>`;
    },
    toNum(f) { return f.n / f.d; }
  },

  /* ════════════════════════════════════════
     INIT
     ════════════════════════════════════════ */
  init() {
    this.parseAlphabet();
    this.buildMatrixGrid();

    /* Botones de tamaño */
    document.querySelectorAll('.crypto-size-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.crypto-size-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.n = parseInt(btn.dataset.size);
        this.buildMatrixGrid();
        this.buildDecryptGrid();
      });
    });

    document.getElementById('btnApplyAlphabet').addEventListener('click', () => {
      this.parseAlphabet();
      this.validate();
    });

    document.getElementById('btnEncrypt').addEventListener('click', () => this.encrypt());

    document.getElementById('btnDecryptAuto').addEventListener('click', () => this.decryptAuto());
    document.getElementById('btnDecryptManual').addEventListener('click', () => this.decryptManual());

    document.getElementById('btnCollapseAll').addEventListener('click', () => {
      document.querySelectorAll('#cryptoStepsContainer details[open]').forEach(d => d.removeAttribute('open'));
    });
    document.getElementById('btnExpandAll').addEventListener('click', () => {
      document.querySelectorAll('#cryptoStepsContainer details:not([open])').forEach(d => d.setAttribute('open', ''));
    });

    const copyBtn = document.getElementById('btnCopyMatrix');
    if (copyBtn) copyBtn.addEventListener('click', () => {
      if (!this.lastCipherMatrix) return;
      const text = this.lastCipherMatrix.map(row => row.join(', ')).join('\n');
      navigator.clipboard.writeText(text);
      copyBtn.textContent = '✓ Copiado';
      setTimeout(() => copyBtn.textContent = 'Copiar Matriz', 1500);
    });

    /* Tabs descifrado */
    document.querySelectorAll('.crypto-dtab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.crypto-dtab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        document.getElementById('dtabAuto').style.display = tab.dataset.dtab === 'auto' ? '' : 'none';
        document.getElementById('dtabManual').style.display = tab.dataset.dtab === 'manual' ? '' : 'none';
        document.getElementById('dtabText').style.display = tab.dataset.dtab === 'text' ? '' : 'none';
      });
    });

    document.getElementById('btnDecryptText').addEventListener('click', () => this.decryptText());

    /* Botón pegar resultado cifrado en grid manual */
    document.getElementById('btnPasteMatrix').addEventListener('click', () => this.pasteMatrixToGrid());

    /* Botones +/- columnas de la matriz manual de descifrado */
    document.querySelectorAll('.crypto-col-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const delta = parseInt(btn.dataset.cols);
        const next = this.decryptCols + delta;
        if (next >= 1 && next <= 20) {
          this.decryptCols = next;
          this.buildDecryptGrid();
        }
      });
    });

    this.buildDecryptGrid();
  },

  /* ════════════════════════════════════════
     ALFABETO
     ════════════════════════════════════════ */
  parseAlphabet() {
    try {
      const raw = document.getElementById('cryptoAlphabetInput').value;
      this.alphabet = JSON.parse(raw);
      this.invAlphabet = {};
      let len = 0;
      for (const [ch, num] of Object.entries(this.alphabet)) {
        this.invAlphabet[num] = ch;
        len++;
      }
      document.getElementById('alphabetBadge').textContent = `${len} símbolos`;
      this.renderAlphabetGrid();
    } catch (e) {
      document.getElementById('alphabetBadge').textContent = 'JSON inválido';
    }
  },

  renderAlphabetGrid() {
    const grid = document.getElementById('cryptoAlphabetGrid');
    grid.innerHTML = '';
    for (const [ch, num] of Object.entries(this.alphabet)) {
      const cell = document.createElement('div');
      cell.className = 'crypto-alpha-cell';
      const display = ch === ' ' ? '␣' : ch;
      cell.innerHTML = `<span class="crypto-alpha-char">${display}</span><span class="crypto-alpha-num">${num}</span>`;
      grid.appendChild(cell);
    }
  },

  /* ════════════════════════════════════════
     MATRIZ CIFRADORA
     ════════════════════════════════════════ */
  buildMatrixGrid() {
    const grid = document.getElementById('cryptoMatrixInputGrid');
    grid.style.gridTemplateColumns = `repeat(${this.n}, 1fr)`;
    grid.innerHTML = '';

    const defaults = {
      2: [[1, 1], [1, 2]],
      3: [[1, 1, 1], [0, 1, 1], [0, 0, 1]]
    };
    const def = defaults[this.n];

    this.K = [];
    for (let r = 0; r < this.n; r++) {
      this.K[r] = [];
      for (let c = 0; c < this.n; c++) {
        const val = def ? (def[r] ? def[r][c] : (r === c ? 1 : 0)) : (r === c ? 1 : 0);
        this.K[r][c] = val;
        const inp = document.createElement('input');
        inp.type = 'number';
        inp.value = val;
        inp.setAttribute('aria-label', `K[${r + 1}][${c + 1}]`);
        const rr = r, cc = c;
        inp.addEventListener('input', e => {
          this.K[rr][cc] = parseInt(e.target.value) || 0;
          this.validate();
        });
        grid.appendChild(inp);
      }
    }
    this.validate();
  },

  /* ════════════════════════════════════════
     MATRIZ CIFRADA MANUAL (descifrado)
     ════════════════════════════════════════ */
  buildDecryptGrid() {
    const grid = document.getElementById('decryptMatrixGrid');
    const cols = this.decryptCols;
    grid.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
    grid.innerHTML = '';
    document.getElementById('decryptColCount').textContent = cols;

    this.decryptGrid = [];
    for (let r = 0; r < this.n; r++) {
      this.decryptGrid[r] = [];
      for (let c = 0; c < cols; c++) {
        this.decryptGrid[r][c] = 0;
        const inp = document.createElement('input');
        inp.type = 'number';
        inp.value = 0;
        inp.setAttribute('aria-label', `C[${r + 1}][${c + 1}]`);
        const rr = r, cc = c;
        inp.addEventListener('input', e => {
          this.decryptGrid[rr][cc] = parseInt(e.target.value) || 0;
        });
        grid.appendChild(inp);
      }
    }
  },

  /* ════════════════════════════════════════
     MATH - BÁSICAS
     ════════════════════════════════════════ */
  _gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { [a, b] = [b, a % b]; } return a; },

  det(M) {
    const n = M.length;
    if (n === 1) return M[0][0];
    if (n === 2) return M[0][0] * M[1][1] - M[0][1] * M[1][0];
    let d = 0;
    for (let c = 0; c < n; c++) {
      const sub = [];
      for (let r = 1; r < n; r++) sub.push(M[r].filter((_, j) => j !== c));
      d += ((c % 2 === 0) ? 1 : -1) * M[0][c] * this.det(sub);
    }
    return d;
  },

  cofactorMatrix(M) {
    const n = M.length;
    const C = Array.from({ length: n }, () => Array(n).fill(0));
    if (n === 1) { C[0][0] = 1; return C; }
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const sub = [];
        for (let i = 0; i < n; i++) {
          if (i === r) continue;
          sub.push(M[i].filter((_, j) => j !== c));
        }
        C[r][c] = ((r + c) % 2 === 0 ? 1 : -1) * this.det(sub);
      }
    }
    return C;
  },

  transpose(M) {
    const rows = M.length, cols = M[0].length;
    return Array.from({ length: cols }, (_, i) => Array.from({ length: rows }, (_, j) => M[j][i]));
  },

  /** Devuelve la inversa como matriz de Fracciones exactas, o null si det=0. */
  inverseExact(M) {
    const d = this.det(M);
    if (d === 0) return null;
    const adj = this.transpose(this.cofactorMatrix(M));
    const n = M.length;
    const inv = Array.from({ length: n }, (_, r) =>
      Array.from({ length: n }, (_, c) => this.Frac.create(adj[r][c], d))
    );
    return { inv, det: d, adj };
  },

  /* ════════════════════════════════════════
     GAUSS-JORDAN — Inversa paso a paso
     ════════════════════════════════════════ */

  /**
   * Ejecuta Gauss-Jordan sobre [A | I] sin intercambio de filas.
   * Agrupa normalización + eliminación por columna en un solo paso.
   * Cada paso lleva ops[] con la operación que se aplicó a cada fila.
   */
  gaussJordan(M) {
    const F = this.Frac;
    const n = M.length;

    // Construir matriz aumentada [A | I] con fracciones
    const aug = [];
    for (let r = 0; r < n; r++) {
      aug[r] = [];
      for (let c = 0; c < n; c++) aug[r][c] = F.fromInt(M[r][c]);
      for (let c = 0; c < n; c++) aug[r][n + c] = F.fromInt(r === c ? 1 : 0);
    }

    const steps = [];
    const snap = () => aug.map(row => row.map(f => ({ n: f.n, d: f.d })));

    // Paso 0: estado inicial
    steps.push({
      title: 'Matriz Aumentada Inicial  [K | I]',
      reason: 'Formamos la matriz aumentada [K | I] para aplicar Gauss-Jordan.',
      ops: [],
      aug: snap(),
      pivotCol: -1, targetRows: []
    });

    for (let col = 0; col < n; col++) {
      if (F.isZero(aug[col][col])) return null; // singular (sin intercambio)

      const ops = [];          // operación por fila
      const targetRows = [];   // filas que se modifican

      // 1) Normalizar pivote si ≠ 1
      const pivot = aug[col][col];
      if (!F.isOne(pivot)) {
        const reciprocal = F.div(F.fromInt(1), pivot);
        const recipStr = F.toStr(reciprocal);
        for (let c2 = 0; c2 < 2 * n; c2++) {
          aug[col][c2] = F.div(aug[col][c2], pivot);
        }
        ops.push({ row: col, text: `R${col + 1} ← (${recipStr})·R${col + 1}`, kind: 'pivot' });
      }

      // 2) Eliminar en todas las demás filas
      for (let r = 0; r < n; r++) {
        if (r === col) continue;
        const factor = aug[r][col];
        if (F.isZero(factor)) continue;

        const absFactor = { n: Math.abs(factor.n), d: factor.d };
        const absStr = F.toStr(absFactor);
        const sign = factor.n > 0 ? '-' : '+';
        const coeff = absStr === '1' ? '' : absStr + '·';

        for (let c2 = 0; c2 < 2 * n; c2++) {
          aug[r][c2] = F.sub(aug[r][c2], F.mul(factor, aug[col][c2]));
        }

        ops.push({ row: r, text: `R${r + 1} ← R${r + 1} ${sign} ${coeff}R${col + 1}`, kind: 'elim' });
        targetRows.push(r);
      }

      if (ops.length > 0) {
        steps.push({
          title: `Pivote columna ${col + 1}  —  hacer ceros y pivote = 1`,
          reason: `Pivote en (${col + 1}, ${col + 1}). Se normaliza y se eliminan las demás entradas de la columna.`,
          ops,
          aug: snap(),
          pivotCol: col,
          targetRows
        });
      }
    }

    // Extraer inversa
    const inv = [];
    for (let r = 0; r < n; r++) {
      inv[r] = [];
      for (let c = 0; c < n; c++) inv[r][c] = aug[r][n + c];
    }

    return { inv, steps };
  },

  /**
   * Renderiza el proceso Gauss-Jordan completo como HTML.
   */
  renderGaussJordanHTML(steps, n) {
    const F = this.Frac;
    let html = '';

    for (let s = 0; s < steps.length; s++) {
      const st = steps[s];
      const isLast = s === steps.length - 1;

      html += `<div class="gj-step${isLast ? ' gj-step-final' : ''}">`;
      html += `<div class="gj-step-header">`;
      html += `<span class="gj-step-num">Paso ${s}</span>`;
      html += `<span class="gj-step-title">${st.title}</span>`;
      html += `</div>`;

      // Per-row operations list (compact)
      if (st.ops.length) {
        html += `<div class="gj-ops">`;
        for (const op of st.ops) {
          const cls = op.kind === 'pivot' ? 'gj-op-pivot' : 'gj-op-elim';
          html += `<code class="gj-op-tag ${cls}">${op.text}</code>`;
        }
        html += `</div>`;
      }
      html += `<div class="gj-reason">${st.reason}</div>`;

      // Augmented matrix with row-level ops
      html += this._renderAugMatrix(st.aug, n, st.pivotCol, st.targetRows, st.ops);

      html += `</div>`;
    }

    // Conclusion
    html += `<div class="gj-conclusion">`;
    html += `<div class="gj-conclusion-label">✔ La parte izquierda es la identidad I. La parte derecha es K⁻¹.</div>`;
    html += `<div class="gj-conclusion-eq">[K | I] → [I | K⁻¹]</div>`;
    html += `</div>`;

    return html;
  },

  /**
   * Renderiza una matriz aumentada con resaltados y etiqueta de operación por fila.
   */
  _renderAugMatrix(aug, n, pivotCol, targetRows, ops) {
    const F = this.Frac;
    const opMap = {};
    if (ops) ops.forEach(op => { opMap[op.row] = op; });

    let html = `<div class="gj-aug-wrap">`;
    html += `<div class="gj-bracket">[</div>`;
    html += `<div class="gj-aug-body">`;

    for (let r = 0; r < n; r++) {
      const isPivotR = r === pivotCol;
      const isTarget = targetRows && targetRows.includes(r);
      let rowCls = 'gj-row';
      if (isPivotR) rowCls += ' gj-row-pivot';
      if (isTarget) rowCls += ' gj-row-target';

      html += `<div class="${rowCls}">`;

      // Left half (A side)
      for (let c = 0; c < n; c++) {
        let cls = 'gj-cell';
        if (r === pivotCol && c === pivotCol) cls += ' gj-cell-pivot';
        else if (c === pivotCol) cls += ' gj-cell-col';
        html += `<span class="${cls}">${F.toHTML(aug[r][c])}</span>`;
      }

      // Separator
      html += `<span class="gj-sep">│</span>`;

      // Right half (I side)
      for (let c = n; c < 2 * n; c++) {
        let cls = 'gj-cell gj-cell-right';
        if (isPivotR || isTarget) cls += ' gj-cell-active';
        html += `<span class="${cls}">${F.toHTML(aug[r][c])}</span>`;
      }

      // Row operation label
      if (opMap[r]) {
        const cls = opMap[r].kind === 'pivot' ? 'gj-row-label-pivot' : 'gj-row-label-elim';
        html += `<span class="gj-row-label ${cls}">← ${opMap[r].text}</span>`;
      }

      html += `</div>`;
    }

    html += `</div>`;
    html += `<div class="gj-bracket">]</div>`;
    html += `</div>`;
    return html;
  },

  /** Multiplica Frac[][] × int[][] → Frac[][] */
  matMulFracInt(A, B) {
    const rows = A.length, cols = B[0].length, inner = B.length;
    return Array.from({ length: rows }, (_, r) =>
      Array.from({ length: cols }, (_, c) => {
        let s = this.Frac.fromInt(0);
        for (let k = 0; k < inner; k++) {
          s = this.Frac.add(s, this.Frac.mul(A[r][k], this.Frac.fromInt(B[k][c])));
        }
        return s;
      })
    );
  },

  /** Multiplica int[][] × int[][] → int[][] */
  matMul(A, B) {
    const rows = A.length, cols = B[0].length, inner = B.length;
    return Array.from({ length: rows }, (_, r) =>
      Array.from({ length: cols }, (_, c) => {
        let s = 0;
        for (let k = 0; k < inner; k++) s += A[r][k] * B[k][c];
        return s;
      })
    );
  },

  /* ════════════════════════════════════════
     VALIDACIÓN
     ════════════════════════════════════════ */
  validate() {
    const el = document.getElementById('cryptoValidationAlert');
    const d = this.det(this.K);
    if (d !== 0) {
      el.className = 'crypto-validation crypto-valid';
      el.innerHTML =
        `<strong>✅ Matriz invertible</strong>` +
        `<span>det(K) = ${d} ≠ 0</span>` +
        `<span>La inversa K⁻¹ = (1/${d}) · Adj(K)</span>`;
      return true;
    }
    el.className = 'crypto-validation crypto-invalid';
    el.innerHTML =
      `<strong>❌ Matriz NO invertible</strong>` +
      `<span>det(K) = 0</span>` +
      `<span>No existe inversa → no se puede descifrar.</span>`;
    return false;
  },

  /* ════════════════════════════════════════
     HTML HELPERS
     ════════════════════════════════════════ */

  /** Renderiza una matriz de enteros. */
  matrixHTML(M, label, highlight) {
    const n = M.length, cols = M[0].length;
    let html = `<div class="crypto-mat-display">`;
    if (label) html += `<div class="crypto-mat-label">${label} =</div>`;
    html += `<div class="crypto-mat-bracket">[</div><div class="crypto-mat-body">`;
    for (let r = 0; r < n; r++) {
      const rowHl = highlight && highlight.row === r ? ' crypto-mat-row-hl' : '';
      html += `<div class="crypto-mat-row${rowHl}">`;
      for (let c = 0; c < cols; c++) {
        const cellHl = highlight && highlight.row === r && highlight.col === c ? ' crypto-mat-cell-hl' : '';
        const colHl = highlight && highlight.col === c && !(highlight.row === r) ? ' crypto-mat-col-hl' : '';
        html += `<span class="crypto-mat-cell${cellHl}${colHl}">${M[r][c]}</span>`;
      }
      html += `</div>`;
    }
    html += `</div><div class="crypto-mat-bracket">]</div></div>`;
    return html;
  },

  /** Renderiza una matriz de Fracciones. */
  matrixFracHTML(M, label) {
    const n = M.length, cols = M[0].length;
    let html = `<div class="crypto-mat-display">`;
    if (label) html += `<div class="crypto-mat-label">${label} =</div>`;
    html += `<div class="crypto-mat-bracket">[</div><div class="crypto-mat-body">`;
    for (let r = 0; r < n; r++) {
      html += `<div class="crypto-mat-row">`;
      for (let c = 0; c < cols; c++) {
        html += `<span class="crypto-mat-cell crypto-frac-cell">${this.Frac.toHTML(M[r][c])}</span>`;
      }
      html += `</div>`;
    }
    html += `</div><div class="crypto-mat-bracket">]</div></div>`;
    return html;
  },

  /** Renderiza una matriz de Fracciones como resultado numérico (valor decimal entre paréntesis si no entero). */
  matrixFracResultHTML(M, label) {
    const n = M.length, cols = M[0].length;
    let html = `<div class="crypto-mat-display">`;
    if (label) html += `<div class="crypto-mat-label">${label} =</div>`;
    html += `<div class="crypto-mat-bracket">[</div><div class="crypto-mat-body">`;
    for (let r = 0; r < n; r++) {
      html += `<div class="crypto-mat-row">`;
      for (let c = 0; c < cols; c++) {
        const f = M[r][c];
        if (f.d === 1) {
          html += `<span class="crypto-mat-cell">${f.n}</span>`;
        } else {
          html += `<span class="crypto-mat-cell crypto-frac-cell">${this.Frac.toHTML(f)}</span>`;
        }
      }
      html += `</div>`;
    }
    html += `</div><div class="crypto-mat-bracket">]</div></div>`;
    return html;
  },

  step(container, title, contentHTML, open) {
    const card = document.createElement('div');
    card.className = 'crypto-step-card';
    card.innerHTML =
      `<details${open ? ' open' : ''}>` +
      `<summary class="crypto-step-title">${title}</summary>` +
      `<div class="crypto-step-body">${contentHTML}</div>` +
      `</details>`;
    container.appendChild(card);
    return card;
  },

  escapeHTML(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  },

  displayChar(ch) {
    if (ch === ' ') return '␣';
    return this.escapeHTML(ch);
  },

  /* ════════════════════════════════════════
     CIFRADO
     ════════════════════════════════════════ */
  encrypt() {
    if (!this.validate()) return;
    const container = document.getElementById('cryptoStepsContainer');
    container.innerHTML = '';

    const raw = document.getElementById('cryptoPlainText').value; // case-sensitive, conservar espacios
    if (!raw.length) {
      container.innerHTML = '<div class="crypto-empty-state"><p>⚠️ Ingresa texto para cifrar.</p></div>';
      return;
    }

    /* ─── Validar caracteres contra el alfabeto ─── */
    const missing = [];
    for (const ch of raw) {
      if (this.alphabet[ch] === undefined && !missing.includes(ch)) missing.push(ch);
    }
    if (missing.length) {
      container.innerHTML = `<div class="crypto-empty-state"><p>❌ Caracteres no definidos en el alfabeto: <strong>${missing.map(c => this.displayChar(c)).join(', ')}</strong></p><p>Agrégalos al JSON del alfabeto o modifica el texto.</p></div>`;
      return;
    }

    /* ─── PASO 1: Texto → Números ─── */
    let nums = [];
    let mapHTML = '';
    for (const ch of raw) {
      nums.push(this.alphabet[ch]);
      mapHTML += `<div class="crypto-map-pair"><span class="crypto-map-char">${this.displayChar(ch)}</span><span class="crypto-map-arrow">↓</span><span class="crypto-map-num">${this.alphabet[ch]}</span></div>`;
    }

    /* Padding */
    let padded = false;
    const padChar = document.getElementById('cryptoPadChar').value || '_';
    if (this.alphabet[padChar] === undefined) {
      container.innerHTML = `<div class="crypto-empty-state"><p>❌ El carácter de relleno "<strong>${this.displayChar(padChar)}</strong>" no está definido en el alfabeto.</p></div>`;
      return;
    }
    while (nums.length % this.n !== 0) {
      padded = true;
      nums.push(this.alphabet[padChar]);
      mapHTML += `<div class="crypto-map-pair crypto-map-pad"><span class="crypto-map-char">${this.displayChar(padChar)}</span><span class="crypto-map-arrow">↓</span><span class="crypto-map-num">${this.alphabet[padChar]}</span></div>`;
    }

    this.step(container, '① Texto → Secuencia Numérica',
      `<p class="crypto-math-line">Texto original: <strong>"${this.escapeHTML(raw)}"</strong> (${raw.length} caracteres${padded ? `, + padding "${this.displayChar(padChar)}" para completar bloques` : ''})</p>` +
      `<div class="crypto-map-grid">${mapHTML}</div>` +
      `<p class="crypto-math-line">Secuencia: [${nums.join(', ')}]</p>` +
      (padded ? `<p class="crypto-note">⚠ Se añadió relleno con "${this.displayChar(padChar)}" (valor ${this.alphabet[padChar]}) para completar bloques de ${this.n}.</p>` : ''),
      true
    );

    /* ─── PASO 2: Bloques → Matriz del mensaje ─── */
    const numBlocks = nums.length / this.n;
    const M = Array.from({ length: this.n }, (_, r) =>
      Array.from({ length: numBlocks }, (_, b) => nums[b * this.n + r])
    );

    let blocksHTML = '<p class="crypto-math-line">Cada bloque de ' + this.n + ' números forma una columna de la matriz M:</p>';
    blocksHTML += '<div class="crypto-blocks-row">';
    for (let b = 0; b < numBlocks; b++) {
      blocksHTML += `<div class="crypto-block"><strong>Bloque ${b + 1}:</strong><br>`;
      for (let r = 0; r < this.n; r++) {
        const idx = b * this.n + r;
        const ch = idx < raw.length ? raw[idx] : padChar;
        blocksHTML += `${this.displayChar(ch)} = ${M[r][b]}<br>`;
      }
      blocksHTML += '</div>';
    }
    blocksHTML += '</div>';
    blocksHTML += this.matrixHTML(M, 'M');

    this.step(container, '② Bloques & Matriz del Mensaje', blocksHTML, true);

    /* ─── PASO 3: Mostrar la matriz cifradora ─── */
    this.step(container, '③ Matriz Cifradora K',
      `<p class="crypto-math-line">Matriz cifradora definida por el usuario (${this.n}×${this.n}), det(K) = ${this.det(this.K)}</p>` +
      this.matrixHTML(this.K, 'K'),
      true
    );

    /* ─── PASO 4: Multiplicación K × M paso a paso ─── */
    const R = this.matMul(this.K, M);
    this.lastCipherMatrix = R;

    let mulHTML = '';
    mulHTML += `<p class="crypto-math-line"><strong>C = K × M</strong></p>`;
    mulHTML += `<div class="crypto-mul-equation">`;
    mulHTML += this.matrixHTML(this.K, 'K');
    mulHTML += `<span class="crypto-mul-op">×</span>`;
    mulHTML += this.matrixHTML(M, 'M');
    mulHTML += `<span class="crypto-mul-op">=</span>`;
    mulHTML += this.matrixHTML(R, 'C');
    mulHTML += `</div>`;

    mulHTML += this._buildCellByCell(this.K, M, R, 'K', 'M');

    this.step(container, '④ Multiplicación Paso a Paso (K × M)', mulHTML, true);

    /* ─── PASO 5: Resultado = Matriz Cifrada ─── */
    let resultHTML = `<p class="crypto-math-line">El resultado del cifrado es la <strong>Matriz Cifrada C</strong>:</p>`;
    resultHTML += this.matrixHTML(R, 'C');
    resultHTML += `<div class="crypto-final-text"><strong>Matriz Cifrada</strong><br>`;
    resultHTML += `<table class="crypto-result-table"><tbody>`;
    for (let r = 0; r < R.length; r++) {
      resultHTML += `<tr>`;
      for (let c = 0; c < R[0].length; c++) {
        resultHTML += `<td>${R[r][c]}</td>`;
      }
      resultHTML += `</tr>`;
    }
    resultHTML += `</tbody></table></div>`;

    this.step(container, '⑤ Resultado Final — Matriz Cifrada', resultHTML, true);

    /* Actualizar UI */
    const box = document.getElementById('encryptResultBox');
    box.innerHTML = '';
    let tbl = `<table class="crypto-result-table"><tbody>`;
    for (let r = 0; r < R.length; r++) {
      tbl += `<tr>`;
      for (let c = 0; c < R[0].length; c++) tbl += `<td>${R[r][c]}</td>`;
      tbl += `</tr>`;
    }
    tbl += `</tbody></table>`;
    box.innerHTML = tbl;
    const copyBtn = document.getElementById('btnCopyMatrix');
    if (copyBtn) copyBtn.style.display = 'inline-block';
    const pasteBtn = document.getElementById('btnPasteMatrix');
    if (pasteBtn) pasteBtn.style.display = 'inline-block';
  },

  /* ════════════════════════════════════════
     DESCIFRADO AUTOMÁTICO
     ════════════════════════════════════════ */
  decryptAuto() {
    if (!this.lastCipherMatrix) {
      document.getElementById('decryptAutoResultBox').innerHTML = '<em>No hay matriz cifrada. Cifra un mensaje primero.</em>';
      return;
    }
    this._decrypt(this.lastCipherMatrix, 'decryptAutoResultBox');
  },

  /* ════════════════════════════════════════
     DESCIFRADO DESDE TEXTO
     ════════════════════════════════════════ */
  decryptText() {
    const text = document.getElementById('cryptoCipherText').value;
    if (!text) {
      document.getElementById('decryptTextResultBox').innerHTML = '<em>Ingresa el texto cifrado.</em>';
      return;
    }
    if (!this.validate()) return;

    const nums = [];
    for (const ch of text) {
      const idx = this.alphabet[ch];
      if (idx === undefined) {
        document.getElementById('decryptTextResultBox').innerHTML = `<em>Carácter “${ch}” no está en el alfabeto.</em>`;
        return;
      }
      nums.push(idx);
    }

    const pad = parseInt(document.getElementById('cryptoPadding')?.value) || 0;
    while (nums.length % this.n !== 0) nums.push(pad);

    const cols = nums.length / this.n;
    const matrix = [];
    for (let r = 0; r < this.n; r++) {
      matrix[r] = [];
      for (let c = 0; c < cols; c++) {
        matrix[r][c] = nums[r + c * this.n];
      }
    }

    this._decrypt(matrix, 'decryptTextResultBox');
  },

  /* ════════════════════════════════════════
     DESCIFRADO MANUAL
     ════════════════════════════════════════ */
  decryptManual() {
    // Read from the visual grid
    const rows = this.decryptGrid;
    if (!rows.length || !rows[0].length) {
      document.getElementById('decryptManualResultBox').innerHTML = '<em>Ingresa valores en la matriz.</em>';
      return;
    }
    this._decrypt(rows, 'decryptManualResultBox');
  },

  /* ════════════════════════════════════════
     PEGAR RESULTADO CIFRADO EN GRID MANUAL
     ════════════════════════════════════════ */
  pasteMatrixToGrid() {
    if (!this.lastCipherMatrix) return;
    const C = this.lastCipherMatrix;
    this.decryptCols = C[0].length;
    this.buildDecryptGrid();
    const grid = document.getElementById('decryptMatrixGrid');
    const inputs = grid.querySelectorAll('input');
    for (let r = 0; r < this.n; r++) {
      for (let c = 0; c < this.decryptCols; c++) {
        const val = C[r][c];
        this.decryptGrid[r][c] = val;
        inputs[r * this.decryptCols + c].value = val;
      }
    }
  },

  /* ════════════════════════════════════════
     DESCIFRADO CORE
     ════════════════════════════════════════ */
  _decrypt(cipherMatrix, resultBoxId) {
    if (!this.validate()) return;

    const container = document.getElementById('cryptoStepsContainer');
    container.innerHTML = '';

    const C = cipherMatrix;

    /* ─── PASO 1: Mostrar la Matriz Cifrada ─── */
    this.step(container, '① Matriz Cifrada C',
      `<p class="crypto-math-line">Matriz cifrada a descifrar (${C.length}×${C[0].length}):</p>` +
      this.matrixHTML(C, 'C'),
      true
    );

    /* ─── PASO 2: Mostrar K ─── */
    this.step(container, '② Matriz Cifradora K',
      `<p class="crypto-math-line">Matriz cifradora original, det(K) = ${this.det(this.K)}</p>` +
      this.matrixHTML(this.K, 'K'),
      true
    );

    /* ─── PASO 3: Calcular K⁻¹ mediante Gauss-Jordan ─── */
    const gjResult = this.gaussJordan(this.K);
    if (!gjResult) {
      container.innerHTML = '<div class="crypto-empty-state"><p>❌ det(K) = 0. La matriz no es invertible. No se puede descifrar.</p></div>';
      return;
    }

    const { inv: Kinv, steps: gjSteps } = gjResult;

    let invHTML = '';
    invHTML += `<div class="crypto-math-line"><strong>det(K)</strong> = ${this.det(this.K)}</div>`;
    invHTML += `<div class="crypto-math-line">Como det(K) ≠ 0, la inversa existe. La obtenemos mediante <strong>Gauss-Jordan</strong>.</div>`;
    invHTML += `<div class="crypto-math-line">Método: transformar [K | I] → [I | K⁻¹] usando operaciones elementales por filas.</div>`;
    invHTML += '<hr class="crypto-hr">';
    invHTML += this.renderGaussJordanHTML(gjSteps, this.n);
    invHTML += '<hr class="crypto-hr">';
    invHTML += `<div class="crypto-math-line"><strong>Resultado final:</strong></div>`;
    invHTML += this.matrixFracHTML(Kinv, 'K⁻¹');

    this.step(container, '③ Cálculo de K⁻¹ — Método Gauss-Jordan [K | I] → [I | K⁻¹]', invHTML, true);

    /* ─── PASO 4: Multiplicación K⁻¹ × C paso a paso ─── */
    const Mfrac = this.matMulFracInt(Kinv, C);

    // Convertir a enteros (si el cifrado fue válido, deben ser enteros)
    const Mint = Mfrac.map(row => row.map(f => {
      if (f.d === 1) return f.n;
      return this.Frac.toNum(f); // fallback decimal
    }));

    // Verificar si todos son enteros
    const allIntegers = Mfrac.every(row => row.every(f => f.d === 1));

    let mulHTML = '';
    mulHTML += `<p class="crypto-math-line"><strong>M = K⁻¹ × C</strong></p>`;
    mulHTML += `<div class="crypto-mul-equation">`;
    mulHTML += this.matrixFracHTML(Kinv, 'K⁻¹');
    mulHTML += `<span class="crypto-mul-op">×</span>`;
    mulHTML += this.matrixHTML(C, 'C');
    mulHTML += `<span class="crypto-mul-op">=</span>`;
    mulHTML += this.matrixFracResultHTML(Mfrac, 'M');
    mulHTML += `</div>`;

    /* Detalle celda por celda */
    mulHTML += this._buildCellByCellFrac(Kinv, C, Mfrac, 'K⁻¹', 'C');

    this.step(container, '④ Multiplicación Paso a Paso (K⁻¹ × C)', mulHTML, true);

    /* ─── PASO 5: Reconstruir texto ─── */
    let resultHTML = '';
    if (!allIntegers) {
      resultHTML += `<p class="crypto-note">⚠ Algunos valores no son enteros. La matriz cifrada puede no corresponder a esta clave.</p>`;
    }

    // Leer columna por columna
    const numsCols = [];
    for (let c = 0; c < Mfrac[0].length; c++) {
      for (let r = 0; r < Mfrac.length; r++) {
        numsCols.push(allIntegers ? Mint[r][c] : Math.round(this.Frac.toNum(Mfrac[r][c])));
      }
    }

    let rebuiltHTML = '<div class="crypto-map-grid">';
    let rebuiltText = '';
    for (const v of numsCols) {
      const ch = this.invAlphabet[v];
      if (ch !== undefined) {
        rebuiltText += ch;
        rebuiltHTML += `<div class="crypto-map-pair"><span class="crypto-map-num">${v}</span><span class="crypto-map-arrow">↓</span><span class="crypto-map-char">${this.displayChar(ch)}</span></div>`;
      } else {
        rebuiltText += '?';
        rebuiltHTML += `<div class="crypto-map-pair crypto-map-pad"><span class="crypto-map-num">${v}</span><span class="crypto-map-arrow">↓</span><span class="crypto-map-char">?</span></div>`;
      }
    }
    rebuiltHTML += '</div>';

    resultHTML += `<p class="crypto-math-line">Matriz recuperada:</p>`;
    if (allIntegers) {
      resultHTML += this.matrixHTML(Mint, 'M');
    } else {
      resultHTML += this.matrixFracResultHTML(Mfrac, 'M');
    }
    resultHTML += `<hr class="crypto-hr">`;
    resultHTML += `<p class="crypto-math-line">Conversión Números → Texto (leyendo columna por columna):</p>`;
    resultHTML += rebuiltHTML;
    resultHTML += `<div class="crypto-final-text"><strong>${this.escapeHTML(rebuiltText)}</strong></div>`;

    this.step(container, '⑤ Resultado Final — Texto Recuperado', resultHTML, true);

    /* UI */
    document.getElementById(resultBoxId).innerHTML = `<strong>${this.escapeHTML(rebuiltText)}</strong>`;
  },

  /* ════════════════════════════════════════
     DETALLE CELDA POR CELDA (int × int)
     ════════════════════════════════════════ */
  _buildCellByCell(A, B, R, labelA, labelB) {
    const rows = A.length, cols = B[0].length, inner = B.length;
    let html = '<div class="crypto-cell-details">';

    for (let b = 0; b < cols; b++) {
      html += `<div class="crypto-block-section"><h5>Columna ${b + 1}</h5>`;
      for (let r = 0; r < rows; r++) {
        let terms = [], vals = [];
        let sum = 0;
        for (let k = 0; k < inner; k++) {
          const a = A[r][k], bv = B[k][b];
          terms.push(`(${a}×${bv})`);
          vals.push(`${a * bv}`);
          sum += a * bv;
        }
        html +=
          `<div class="crypto-cell-calc">` +
          `<div class="crypto-cell-label">c<sub>${r + 1},${b + 1}</sub></div>` +
          `<div class="crypto-cell-steps">` +
          `<div>= ${terms.join(' + ')}</div>` +
          `<div>= ${vals.join(' + ')}</div>` +
          `<div><strong>= ${sum}</strong></div>` +
          `</div></div>`;
      }
      html += `</div>`;
    }
    html += '</div>';
    return html;
  },

  /* ════════════════════════════════════════
     DETALLE CELDA POR CELDA (Frac × int)
     ════════════════════════════════════════ */
  _buildCellByCellFrac(A, B, R, labelA, labelB) {
    const rows = A.length, cols = B[0].length, inner = B.length;
    let html = '<div class="crypto-cell-details">';

    for (let b = 0; b < cols; b++) {
      html += `<div class="crypto-block-section"><h5>Columna ${b + 1}</h5>`;
      for (let r = 0; r < rows; r++) {
        let terms = [], products = [];
        let sumFrac = this.Frac.fromInt(0);
        for (let k = 0; k < inner; k++) {
          const a = A[r][k], bv = B[k][b];
          const prod = this.Frac.mul(a, this.Frac.fromInt(bv));
          terms.push(`(${this.Frac.toStr(a)} × ${bv})`);
          products.push(this.Frac.toStr(prod));
          sumFrac = this.Frac.add(sumFrac, prod);
        }
        const resultStr = this.Frac.toHTML(sumFrac);
        html +=
          `<div class="crypto-cell-calc">` +
          `<div class="crypto-cell-label">m<sub>${r + 1},${b + 1}</sub></div>` +
          `<div class="crypto-cell-steps">` +
          `<div>= ${terms.join(' + ')}</div>` +
          `<div>= ${products.join(' + ')}</div>` +
          `<div><strong>= ${resultStr}</strong></div>` +
          `</div></div>`;
      }
      html += `</div>`;
    }
    html += '</div>';
    return html;
  }
};

/* ── Bootstrap ── */
window.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => Hill.init(), 300);
});
