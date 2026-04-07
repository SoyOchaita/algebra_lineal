/* ════════════════════════════════════════════════════════════════
   TABLA Y GRÁFICA DE CAYLEY PARA D_n
   Notación estándar: D_n = <a, b | a^n = e, b² = e, bab = a⁻¹>
   Elementos: e, a, a², …, a^(n−1), b, ab, a²b, …, a^(n−1)b
   ════════════════════════════════════════════════════════════════ */
'use strict';

const Cayley = {

  n: 3,
  elements: [],   // Array of { idx, name, html, isRot, k }
  mulTable: [],   // 2D: mulTable[i][j] = index of product elements[i] * elements[j]

  /* ──────────────────────────────────────────────────────
     SUPERSCRIPT HELPER
     ────────────────────────────────────────────────────── */
  _sup(k) {
    if (k === 0) return '';
    if (k === 1) return '';
    const SUP = ['⁰','¹','²','³','⁴','⁵','⁶','⁷','⁸','⁹'];
    return String(k).split('').map(d => SUP[+d]).join('');
  },

  /* ──────────────────────────────────────────────────────
     BUILD ELEMENTS & MULTIPLICATION TABLE
     ────────────────────────────────────────────────────── */
  build(n) {
    this.n = n;
    const els = [];

    // Rotations: a^k for k = 0..n-1
    for (let k = 0; k < n; k++) {
      const name = k === 0 ? 'e' : (k === 1 ? 'a' : `a${this._sup(k)}`);
      const html = k === 0 ? 'e' : (k === 1 ? 'a' : `a<sup>${k}</sup>`);
      els.push({ idx: k, name, html, isRot: true, k });
    }
    // Reflections: a^k * b for k = 0..n-1
    for (let k = 0; k < n; k++) {
      const name = k === 0 ? 'b' : (k === 1 ? 'ab' : `a${this._sup(k)}b`);
      const html = k === 0 ? 'b' : (k === 1 ? 'ab' : `a<sup>${k}</sup>b`);
      els.push({ idx: n + k, name, html, isRot: false, k });
    }

    this.elements = els;

    // Multiplication table using group relations:
    //   a^i * a^j = a^((i+j) mod n)
    //   a^i * (a^j b) = a^((i+j) mod n) b
    //   (a^i b) * a^j = a^((i-j+n) mod n) b
    //   (a^i b) * (a^j b) = a^((i-j+n) mod n)
    const tbl = Array.from({ length: 2 * n }, () => new Array(2 * n));

    for (let i = 0; i < 2 * n; i++) {
      const iRot = i < n;
      const ik = iRot ? i : i - n;
      for (let j = 0; j < 2 * n; j++) {
        const jRot = j < n;
        const jk = jRot ? j : j - n;
        let resIdx;

        if (iRot && jRot) {
          // a^i * a^j = a^((i+j) mod n)
          resIdx = (ik + jk) % n;
        } else if (iRot && !jRot) {
          // a^i * a^j b = a^((i+j) mod n) b
          resIdx = n + (ik + jk) % n;
        } else if (!iRot && jRot) {
          // a^i b * a^j = a^((i-j+n) mod n) b
          resIdx = n + ((ik - jk + n) % n);
        } else {
          // a^i b * a^j b = a^((i-j+n) mod n)
          resIdx = (ik - jk + n) % n;
        }
        tbl[i][j] = resIdx;
      }
    }

    this.mulTable = tbl;
  },

  /* ──────────────────────────────────────────────────────
     CAYLEY TABLE — HTML
     ────────────────────────────────────────────────────── */
  renderTable() {
    const container = document.getElementById('cayleyTableContainer');
    if (!container) return;

    const els = this.elements;
    const tbl = this.mulTable;
    const n2 = els.length;

    let html = '<table class="cayley-table">';
    // Header
    html += '<thead><tr><th class="cayley-corner">∘</th>';
    for (const el of els) {
      html += `<th class="cayley-th" data-ci="${el.idx}">${el.html}</th>`;
    }
    html += '</tr></thead><tbody>';

    // Body
    for (let i = 0; i < n2; i++) {
      html += '<tr>';
      html += `<th class="cayley-th cayley-row-th" data-ri="${els[i].idx}">${els[i].html}</th>`;
      for (let j = 0; j < n2; j++) {
        const res = tbl[i][j];
        html += `<td class="cayley-td" data-ri="${i}" data-ci="${j}" data-res="${res}">${els[res].html}</td>`;
      }
      html += '</tr>';
    }
    html += '</tbody></table>';

    container.innerHTML = html;

    // Interactivity: click on cell → highlight & sync with graph
    container.querySelectorAll('.cayley-td').forEach(td => {
      td.addEventListener('click', () => {
        const ri = parseInt(td.dataset.ri);
        const ci = parseInt(td.dataset.ci);
        const res = parseInt(td.dataset.res);
        this._highlightTableCell(ri, ci);
        this._highlightGraphNode(res);
      });
    });
  },

  _highlightTableCell(ri, ci) {
    const container = document.getElementById('cayleyTableContainer');
    container.querySelectorAll('.cayley-td').forEach(td => td.classList.remove('cayley-active', 'cayley-hl'));
    container.querySelectorAll('.cayley-th').forEach(th => th.classList.remove('cayley-row-hl', 'cayley-col-hl'));

    // Highlight row
    container.querySelectorAll(`.cayley-td[data-ri="${ri}"]`).forEach(td => td.classList.add('cayley-hl'));
    container.querySelectorAll(`.cayley-td[data-ci="${ci}"]`).forEach(td => td.classList.add('cayley-hl'));
    // Highlight headers
    container.querySelectorAll(`.cayley-row-th[data-ri="${this.elements[ri].idx}"]`).forEach(th => th.classList.add('cayley-row-hl'));
    container.querySelectorAll(`.cayley-th[data-ci="${this.elements[ci].idx}"]`).forEach(th => th.classList.add('cayley-col-hl'));
    // Active cell
    const active = container.querySelector(`.cayley-td[data-ri="${ri}"][data-ci="${ci}"]`);
    if (active) active.classList.add('cayley-active');
  },

  /* ──────────────────────────────────────────────────────
     CAYLEY GRAPH — SVG RENDERING
     Layout: two concentric polygons (outer = rotations, inner = reflections)
     ────────────────────────────────────────────────────── */
  _graphNodes: [],   // {idx, x, y}
  _graphEdges: [],   // {from, to, gen:'a'|'b'}
  _svgNS: 'http://www.w3.org/2000/svg',
  _activeNodeIdx: -1,

  renderGraph() {
    const svg = document.getElementById('cayleyGraphSvg');
    if (!svg) return;
    svg.innerHTML = '';

    const n = this.n;
    const n2 = 2 * n;
    const W = 520, H = 520;
    const cx = W / 2, cy = H / 2;
    const rOuter = Math.min(W, H) * 0.38;
    const rInner = rOuter * 0.52;

    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);

    // Compute node positions
    this._graphNodes = [];
    for (let k = 0; k < n; k++) {
      // Rotation nodes on outer ring
      const angle = -Math.PI / 2 + (2 * Math.PI * k) / n;
      this._graphNodes.push({ idx: k, x: cx + rOuter * Math.cos(angle), y: cy + rOuter * Math.sin(angle) });
    }
    for (let k = 0; k < n; k++) {
      // Reflection nodes on inner ring
      const angle = -Math.PI / 2 + (2 * Math.PI * k) / n;
      this._graphNodes.push({ idx: n + k, x: cx + rInner * Math.cos(angle), y: cy + rInner * Math.sin(angle) });
    }

    // Build edges
    this._graphEdges = [];
    for (let k = 0; k < n; k++) {
      // Generator a: a^k → a^((k+1) mod n) — rotation cycle
      this._graphEdges.push({ from: k, to: (k + 1) % n, gen: 'a' });
      // Generator a on reflections: a^k b → a^((k-1+n) mod n) b
      // left-multiply by a: a * (a^k b) = a^(k+1) b — but that doesn't form the cycle
      // Actually: right-multiply by a gives a^k b * a = a^(k-1 mod n) b
      // For a Cayley graph we pick right-multiplication:
      // x → x*a and x → x*b
      // rotation: a^k * a = a^(k+1 mod n) ✓
      // reflection: (a^k b) * a = a^((k-1+n) mod n) b
      this._graphEdges.push({ from: n + k, to: n + ((k - 1 + n) % n), gen: 'a' });
    }
    for (let k = 0; k < n; k++) {
      // Generator b: a^k → a^k b and a^k b → a^k
      // x * b:
      // a^k * b = a^k b
      this._graphEdges.push({ from: k, to: n + k, gen: 'b' });
      // (a^k b) * b = a^k
      this._graphEdges.push({ from: n + k, to: k, gen: 'b' });
    }

    // ── DEFS: arrowheads ──
    const defs = document.createElementNS(this._svgNS, 'defs');
    ['a', 'b'].forEach(gen => {
      const marker = document.createElementNS(this._svgNS, 'marker');
      marker.setAttribute('id', `arrow-${gen}`);
      marker.setAttribute('viewBox', '0 0 10 10');
      marker.setAttribute('refX', '9');
      marker.setAttribute('refY', '5');
      marker.setAttribute('markerWidth', '7');
      marker.setAttribute('markerHeight', '7');
      marker.setAttribute('orient', 'auto-start-reverse');
      const path = document.createElementNS(this._svgNS, 'path');
      path.setAttribute('d', 'M 0 1 L 10 5 L 0 9 Z');
      path.setAttribute('fill', gen === 'a' ? '#2471a3' : '#c0392b');
      marker.appendChild(path);
      defs.appendChild(marker);
    });
    // Highlight markers
    const hlMarker = document.createElementNS(this._svgNS, 'marker');
    hlMarker.setAttribute('id', 'arrow-hl');
    hlMarker.setAttribute('viewBox', '0 0 10 10');
    hlMarker.setAttribute('refX', '9');
    hlMarker.setAttribute('refY', '5');
    hlMarker.setAttribute('markerWidth', '8');
    hlMarker.setAttribute('markerHeight', '8');
    hlMarker.setAttribute('orient', 'auto-start-reverse');
    const hlPath = document.createElementNS(this._svgNS, 'path');
    hlPath.setAttribute('d', 'M 0 1 L 10 5 L 0 9 Z');
    hlPath.setAttribute('fill', '#e67e22');
    hlMarker.appendChild(hlPath);
    defs.appendChild(hlMarker);
    svg.appendChild(defs);

    // ── Draw edges ──
    const edgesGroup = document.createElementNS(this._svgNS, 'g');
    edgesGroup.setAttribute('id', 'cayleyEdgesGroup');

    this._graphEdges.forEach((edge, ei) => {
      const fromN = this._graphNodes[edge.from];
      const toN = this._graphNodes[edge.to];

      // For b-edges (bidirectional between same pair), draw straight line
      // For a-edges, draw curved if needed to avoid overlap
      const isA = edge.gen === 'a';
      const color = isA ? '#2471a3' : '#c0392b';
      const nodeR = 18;

      // Shorten line by node radius
      const dx = toN.x - fromN.x;
      const dy = toN.y - fromN.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 1) return;

      const ux = dx / dist, uy = dy / dist;
      const x1 = fromN.x + ux * nodeR;
      const y1 = fromN.y + uy * nodeR;
      const x2 = toN.x - ux * nodeR;
      const y2 = toN.y - uy * nodeR;

      if (edge.from === edge.to) return; // skip self-loops for b on e when b²=e handled differently

      // For b-edges between rotation k and reflection k, if both directions exist
      // we slightly offset them. Check if reverse edge exists
      const hasReverse = edge.gen === 'b';

      if (hasReverse) {
        // Offset perpendicular
        const px = -uy * 3, py = ux * 3;
        const line = document.createElementNS(this._svgNS, 'line');
        line.setAttribute('x1', x1 + px);
        line.setAttribute('y1', y1 + py);
        line.setAttribute('x2', x2 + px);
        line.setAttribute('y2', y2 + py);
        line.setAttribute('stroke', color);
        line.setAttribute('stroke-width', '1.5');
        line.setAttribute('stroke-opacity', '0.6');
        line.setAttribute('marker-end', `url(#arrow-${edge.gen})`);
        line.dataset.ei = ei;
        line.classList.add('cayley-edge', `cayley-edge-${edge.gen}`);
        edgesGroup.appendChild(line);
      } else {
        // Curved arc for a-edges
        // Curvature proportional to how close the nodes are on the ring
        const midX = (fromN.x + toN.x) / 2;
        const midY = (fromN.y + toN.y) / 2;
        // Perpendicular offset toward center or outward
        const isOuter = edge.from < n && edge.to < n;
        const curveFactor = isOuter ? -16 : 16;
        const ctrlX = midX + (-uy) * curveFactor;
        const ctrlY = midY + (ux) * curveFactor;

        const path = document.createElementNS(this._svgNS, 'path');
        path.setAttribute('d', `M ${x1} ${y1} Q ${ctrlX} ${ctrlY} ${x2} ${y2}`);
        path.setAttribute('stroke', color);
        path.setAttribute('stroke-width', '1.8');
        path.setAttribute('fill', 'none');
        path.setAttribute('stroke-opacity', '0.7');
        path.setAttribute('marker-end', `url(#arrow-${edge.gen})`);
        path.dataset.ei = ei;
        path.classList.add('cayley-edge', `cayley-edge-${edge.gen}`);
        edgesGroup.appendChild(path);
      }
    });
    svg.appendChild(edgesGroup);

    // ── Draw nodes ──
    const nodesGroup = document.createElementNS(this._svgNS, 'g');
    nodesGroup.setAttribute('id', 'cayleyNodesGroup');

    this._graphNodes.forEach(node => {
      const el = this.elements[node.idx];
      const g = document.createElementNS(this._svgNS, 'g');
      g.classList.add('cayley-node-g');
      g.dataset.idx = node.idx;

      const circle = document.createElementNS(this._svgNS, 'circle');
      circle.setAttribute('cx', node.x);
      circle.setAttribute('cy', node.y);
      circle.setAttribute('r', '18');
      circle.setAttribute('fill', el.isRot ? '#ffffff' : '#f5f4f0');
      circle.setAttribute('stroke', el.isRot ? '#2471a3' : '#c0392b');
      circle.setAttribute('stroke-width', node.idx === 0 ? '3' : '2');
      circle.classList.add('cayley-node-circle');
      g.appendChild(circle);

      // Label
      const text = document.createElementNS(this._svgNS, 'text');
      text.setAttribute('x', node.x);
      text.setAttribute('y', node.y);
      text.setAttribute('text-anchor', 'middle');
      text.setAttribute('dominant-baseline', 'central');
      text.setAttribute('font-family', "'JetBrains Mono', monospace");
      text.setAttribute('font-size', this.n <= 4 ? '11' : '9');
      text.setAttribute('font-weight', '600');
      text.setAttribute('fill', '#1a1a2e');
      text.setAttribute('pointer-events', 'none');
      text.textContent = el.name;
      g.appendChild(text);

      // Events
      g.addEventListener('mouseenter', () => this._onNodeHover(node.idx, true));
      g.addEventListener('mouseleave', () => this._onNodeHover(node.idx, false));
      g.addEventListener('click', () => this._onNodeClick(node.idx));

      nodesGroup.appendChild(g);
    });
    svg.appendChild(nodesGroup);

    // ── Legend ──
    this._renderLegend(svg, W, H);
  },

  _renderLegend(svg, W, H) {
    const g = document.createElementNS(this._svgNS, 'g');
    g.setAttribute('transform', `translate(10, ${H - 50})`);

    // a-edge legend
    const lineA = document.createElementNS(this._svgNS, 'line');
    lineA.setAttribute('x1', 0); lineA.setAttribute('y1', 10);
    lineA.setAttribute('x2', 30); lineA.setAttribute('y2', 10);
    lineA.setAttribute('stroke', '#2471a3'); lineA.setAttribute('stroke-width', '2');
    lineA.setAttribute('marker-end', 'url(#arrow-a)');
    g.appendChild(lineA);

    const lblA = document.createElementNS(this._svgNS, 'text');
    lblA.setAttribute('x', 36); lblA.setAttribute('y', 14);
    lblA.setAttribute('font-family', "'Nunito', sans-serif"); lblA.setAttribute('font-size', '11');
    lblA.setAttribute('fill', '#2471a3'); lblA.textContent = 'generador a (rotación)';
    g.appendChild(lblA);

    // b-edge legend
    const lineB = document.createElementNS(this._svgNS, 'line');
    lineB.setAttribute('x1', 0); lineB.setAttribute('y1', 30);
    lineB.setAttribute('x2', 30); lineB.setAttribute('y2', 30);
    lineB.setAttribute('stroke', '#c0392b'); lineB.setAttribute('stroke-width', '2');
    lineB.setAttribute('marker-end', 'url(#arrow-b)');
    g.appendChild(lineB);

    const lblB = document.createElementNS(this._svgNS, 'text');
    lblB.setAttribute('x', 36); lblB.setAttribute('y', 34);
    lblB.setAttribute('font-family', "'Nunito', sans-serif"); lblB.setAttribute('font-size', '11');
    lblB.setAttribute('fill', '#c0392b'); lblB.textContent = 'generador b (reflexión)';
    g.appendChild(lblB);

    svg.appendChild(g);
  },

  /* ──────────────────────────────────────────────────────
     NODE INTERACTIVITY
     ────────────────────────────────────────────────────── */
  _onNodeHover(idx, enter) {
    const svg = document.getElementById('cayleyGraphSvg');
    if (!svg) return;

    const tooltip = document.getElementById('cayleyTooltip');
    if (enter) {
      const el = this.elements[idx];
      const node = this._graphNodes[idx];
      tooltip.innerHTML = `<strong>${el.html}</strong><br>${el.isRot ? 'Rotación' : 'Reflexión'}: a<sup>${el.k}</sup>${el.isRot ? '' : '·b'}`;
      tooltip.style.display = 'block';
      // Position tooltip relative to the svg wrapper
      const svgW = parseFloat(svg.getAttribute('viewBox').split(' ')[2]);
      const svgH = parseFloat(svg.getAttribute('viewBox').split(' ')[3]);
      const wrap = svg.parentElement;
      const wrapW = wrap.clientWidth;
      const scale = wrapW / svgW;
      tooltip.style.left = (node.x * scale - 40) + 'px';
      tooltip.style.top = (node.y * scale - 46) + 'px';

      // Highlight connected edges
      this._graphEdges.forEach((edge, ei) => {
        if (edge.from === idx || edge.to === idx) {
          svg.querySelectorAll(`[data-ei="${ei}"]`).forEach(e => e.classList.add('cayley-edge-hl'));
        }
      });
      // Highlight node
      svg.querySelector(`.cayley-node-g[data-idx="${idx}"] .cayley-node-circle`)
        ?.classList.add('cayley-node-hl');
    } else {
      tooltip.style.display = 'none';
      svg.querySelectorAll('.cayley-edge-hl').forEach(e => e.classList.remove('cayley-edge-hl'));
      svg.querySelectorAll('.cayley-node-hl').forEach(e => e.classList.remove('cayley-node-hl'));
    }
  },

  _onNodeClick(idx) {
    this._highlightGraphNode(idx);
    // Show connections in info
    const info = document.getElementById('cayleyNodeInfo');
    if (!info) return;
    const el = this.elements[idx];
    const productA = this.mulTable[idx][1]; // x * a  (a is index 1 if n>1, else 0)
    const productB = this.mulTable[idx][this.n]; // x * b  (b is index n)
    info.innerHTML =
      `<strong>${el.html}</strong> — ${el.isRot ? 'Rotación' : 'Reflexión'}<br>` +
      `${el.html} · a = ${this.elements[productA].html}<br>` +
      `${el.html} · b = ${this.elements[productB].html}`;
    info.style.display = 'block';
  },

  _highlightGraphNode(idx) {
    const svg = document.getElementById('cayleyGraphSvg');
    if (!svg) return;
    // Clear previous
    svg.querySelectorAll('.cayley-node-active').forEach(e => e.classList.remove('cayley-node-active'));
    svg.querySelectorAll('.cayley-edge-active').forEach(e => e.classList.remove('cayley-edge-active'));
    // Highlight new
    svg.querySelector(`.cayley-node-g[data-idx="${idx}"] .cayley-node-circle`)
      ?.classList.add('cayley-node-active');
  },

  /* ──────────────────────────────────────────────────────
     WORD WALKER — Parse & Animate
     ────────────────────────────────────────────────────── */

  /**
   * Parse a word string like "a²ba" into array of generator steps.
   * Each step is 'a' or 'b'.
   * a² = ['a','a'], a³ = ['a','a','a'], b = ['b']
   */
  parseWord(wordStr) {
    const steps = [];
    const clean = wordStr.replace(/\s+/g, '').replace(/\*/g, '').replace(/·/g, '');
    let i = 0;
    while (i < clean.length) {
      const ch = clean[i];
      if (ch === 'e') { i++; continue; }
      if (ch === 'a' || ch === 'b') {
        // Check for exponent
        let exp = 1;
        if (i + 1 < clean.length) {
          // Check for superscript chars or ^ notation
          const rest = clean.substring(i + 1);
          const supMatch = rest.match(/^(\^?\d+|[⁰¹²³⁴⁵⁶⁷⁸⁹]+)/);
          if (supMatch) {
            let expStr = supMatch[1].replace('^', '');
            // Convert superscript digits
            const supMap = { '⁰':'0','¹':'1','²':'2','³':'3','⁴':'4','⁵':'5','⁶':'6','⁷':'7','⁸':'8','⁹':'9' };
            expStr = expStr.split('').map(c => supMap[c] || c).join('');
            exp = parseInt(expStr) || 1;
            i += 1 + supMatch[0].length;
          } else {
            i++;
          }
        } else {
          i++;
        }
        for (let k = 0; k < exp; k++) steps.push(ch);
      } else {
        i++; // skip unknown
      }
    }
    return steps;
  },

  /**
   * Walk the word through the group starting from e.
   * Returns array of { nodeIdx, gen } where gen is the generator used to reach nodeIdx.
   * First entry is { nodeIdx: 0, gen: null } (start at e).
   */
  walkWord(steps) {
    const path = [{ nodeIdx: 0, gen: null }];
    let current = 0; // index of 'e'

    for (const gen of steps) {
      let genIdx;
      if (gen === 'a') {
        genIdx = 1; // a is element index 1
      } else {
        genIdx = this.n; // b is element index n
      }
      current = this.mulTable[current][genIdx];
      path.push({ nodeIdx: current, gen });
    }
    return path;
  },

  /**
   * Animate a word walk on the graph.
   */
  animateWalk(wordStr) {
    const steps = this.parseWord(wordStr);
    if (steps.length === 0) return;
    const path = this.walkWord(steps);

    const svg = document.getElementById('cayleyGraphSvg');
    if (!svg) return;

    // Clear previous animation state
    svg.querySelectorAll('.cayley-node-walk, .cayley-node-walk-final, .cayley-edge-walk').forEach(e => {
      e.classList.remove('cayley-node-walk', 'cayley-node-walk-final', 'cayley-edge-walk');
    });

    // Show path info
    const pathInfo = document.getElementById('cayleyWalkResult');
    if (pathInfo) {
      let pathStr = path.map(p => this.elements[p.nodeIdx].html).join(' → ');
      pathInfo.innerHTML = `<strong>Recorrido:</strong> ${pathStr}<br><strong>Resultado:</strong> ${this.elements[path[path.length - 1].nodeIdx].html}`;
      pathInfo.style.display = 'block';
    }

    // Animate step by step with GSAP
    const delay = 0.6;

    path.forEach((step, si) => {
      const nodeEl = svg.querySelector(`.cayley-node-g[data-idx="${step.nodeIdx}"] .cayley-node-circle`);

      if (si === 0) {
        // Highlight start node immediately
        gsap.to(nodeEl, { attr: { fill: '#fff3cd', stroke: '#e67e22', 'stroke-width': 3 }, duration: 0.3 });
        return;
      }

      const prev = path[si - 1];
      // Find edge
      const edgeIdx = this._graphEdges.findIndex(e => e.from === prev.nodeIdx && e.to === step.nodeIdx && e.gen === step.gen);

      gsap.delayedCall(delay * si, () => {
        // Highlight edge
        if (edgeIdx >= 0) {
          svg.querySelectorAll(`[data-ei="${edgeIdx}"]`).forEach(e => {
            e.classList.add('cayley-edge-walk');
          });
        }
        // Highlight node
        const isFinal = si === path.length - 1;
        gsap.to(nodeEl, {
          attr: {
            fill: isFinal ? '#d5f5e3' : '#fff3cd',
            stroke: isFinal ? '#27ae60' : '#e67e22',
            'stroke-width': isFinal ? 3.5 : 3
          },
          duration: 0.35,
          ease: 'power2.out'
        });
      });
    });

    // Reset after animation completes
    const totalTime = delay * path.length + 3;
    gsap.delayedCall(totalTime, () => this._clearWalkHighlights());
  },

  _clearWalkHighlights() {
    const svg = document.getElementById('cayleyGraphSvg');
    if (!svg) return;
    svg.querySelectorAll('.cayley-edge-walk').forEach(e => e.classList.remove('cayley-edge-walk'));
    svg.querySelectorAll('.cayley-node-circle').forEach(circle => {
      const g = circle.parentElement;
      const idx = parseInt(g.dataset.idx);
      const el = this.elements[idx];
      gsap.to(circle, {
        attr: {
          fill: el.isRot ? '#ffffff' : '#f5f4f0',
          stroke: el.isRot ? '#2471a3' : '#c0392b',
          'stroke-width': idx === 0 ? 3 : 2
        },
        duration: 0.3
      });
    });
  },

  /* ──────────────────────────────────────────────────────
     QUICK WORD BUTTONS
     ────────────────────────────────────────────────────── */
  renderQuickWords() {
    const container = document.getElementById('cayleyQuickWords');
    if (!container) return;

    const words = [];
    const n = this.n;
    // Basic generators and some products
    words.push('a', 'b');
    if (n >= 3) words.push('a²');
    if (n >= 4) words.push('a³');
    words.push('ab', 'ba', 'a²b');
    if (n >= 3) words.push('bab');
    words.push('b·a·b');

    let html = '';
    for (const w of words) {
      html += `<button class="cayley-word-btn" data-word="${w}">${w}</button>`;
    }
    container.innerHTML = html;

    container.querySelectorAll('.cayley-word-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        // Also set the input
        const input = document.getElementById('cayleyWordInput');
        if (input) input.value = btn.dataset.word;
        this.animateWalk(btn.dataset.word);
      });
    });
  },

  /* ──────────────────────────────────────────────────────
     INIT — called from main app when n changes
     ────────────────────────────────────────────────────── */
  init(n) {
    this.build(n);
    this.renderTable();
    this.renderGraph();
    this.renderQuickWords();

    // Hide volatile info
    const info = document.getElementById('cayleyNodeInfo');
    if (info) info.style.display = 'none';
    const result = document.getElementById('cayleyWalkResult');
    if (result) result.style.display = 'none';

    // Wire up the word input
    const walkBtn = document.getElementById('cayleyWalkBtn');
    if (walkBtn && !walkBtn._bound) {
      walkBtn._bound = true;
      walkBtn.addEventListener('click', () => {
        const input = document.getElementById('cayleyWordInput');
        if (input && input.value.trim()) {
          this.animateWalk(input.value.trim());
        }
      });
    }
  }
};
