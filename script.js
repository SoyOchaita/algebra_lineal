/**
 * ================================================================
 * GRUPOS DIÉDRICOS — script.js
 * Motor matemático general para D_n (n = 3, 4, 5, 6)
 *
 * CONVENCIÓN DE COMPOSICIÓN:
 *   El usuario selecciona A primero, luego B.
 *   Resultado = B∘A, es decir: se aplica A primero, después B.
 *   Matemáticamente: resultado(i) = B(A(i))
 *
 * NOTACIÓN DE PERMUTACIÓN:
 *   perm[i_0] = imagen del sector (i_0+1), valor 1-based.
 *   La fila inferior de la matriz es la imagen de [1,2,...,n].
 *
 * ROTACIONES (verificadas para n=3):
 *   r^k: perm[i_0] = ((i_0 - k + n*100) % n) + 1
 *   k=0 → [1,2,3] = e   ✓
 *   k=1 → [3,1,2] = r   ✓  (312 según enunciado)
 *   k=2 → [2,3,1] = r²  ✓  (231 según enunciado)
 *
 * REFLEXIONES (verificadas para n=3):
 *   s_j: perm[i_0] = (n - i_0 + j) % n + 1
 *   j=0 → [1,3,2] = alpha ✓  (132 según enunciado)
 *   j=1 → [2,1,3] = beta  ✓  (213 según enunciado)
 *   j=2 → [3,2,1] = teta  ✓  (321 según enunciado)
 * ================================================================
 */

'use strict';

/* ════════════════════════════════════════════════════════════════
   § 1. MOTOR MATEMÁTICO
   ════════════════════════════════════════════════════════════════ */

/** Permutación identidad para n elementos: [1, 2, ..., n] */
function identity(n) {
  return Array.from({ length: n }, (_, i) => i + 1);
}

/**
 * Rotación r^k para un polígono de n lados.
 * perm[i_0] = ((i_0 - k + n) % n) + 1
 */
function rotationPerm(n, k) {
  const kk = ((k % n) + n) % n;
  return Array.from({ length: n }, (_, i) => ((i - kk + n) % n) + 1);
}

/**
 * Reflexión s_j para un polígono de n lados.
 * perm[i_0] = (n - i_0 + j) % n + 1
 */
function reflectionPerm(n, j) {
  return Array.from({ length: n }, (_, i) => (n - i + j) % n + 1);
}

/** Genera todas las rotaciones con etiquetas visuales R(kπ/n) */
function generateRotations(n) {
  return Array.from({ length: n }, (_, k) => {
    const perm = rotationPerm(n, k);
    const name   = k === 0 ? `E = R(${n}π/${n})` : `R(${k}π/${n})`;
    const symbol = name;
    return { id: `rot${k}`, name, symbol, perm, type: k === 0 ? 'identity' : 'rotation' };
  });
}

const GREEK_NAMES = [
  'α (alpha)', 'β (beta)', 'γ (gamma)', 'δ (delta)', 
  'ε (epsilon)', 'ζ (zeta)', 'η (eta)', 'θ (theta)',
  'ι (iota)', 'κ (kappa)', 'λ (lambda)', 'μ (mu)'
];

/** Genera todas las reflexiones con etiquetas visuales griegas */
function generateReflections(n) {
  return Array.from({ length: n }, (_, j) => {
    let name;
    if (n === 3) {
      name = ['α (alpha)', 'β (beta)', 'θ (teta)'][j];
    } else {
      name = GREEK_NAMES[j] || `ref${j}`;
    }
    return {
      id:     `ref${j}`,
      name:   name,
      symbol: name,
      perm:   reflectionPerm(n, j),
      type:   'reflection',
    };
  });
}

/** Lista completa de 2n elementos del grupo D_n */
function generateGroup(n) {
  return [...generateRotations(n), ...generateReflections(n)];
}

/**
 * Composición de permutaciones: primero A, luego B.
 * resultado[i_0] = permB[ permA[i_0] - 1 ]
 */
function compose(permA, permB) {
  return permA.map(a => permB[a - 1]);
}

/** Busca el elemento del grupo con la permutación dada. */
function findElement(group, perm) {
  return group.find(el => el.perm.every((v, i) => v === perm[i])) || null;
}

/**
 * Construye la tabla de composición (2D array de IDs).
 * compTable[rowIdx][colIdx] = id del resultado de A∘B
 * donde row = A, col = B. Matemáticamente A∘B aplica A primero, luego B.
 */
function buildTable(group) {
  return group.map(rowEl =>
    group.map(colEl => {
      const composed = compose(rowEl.perm, colEl.perm);
      const result   = findElement(group, composed);
      return result ? result.id : '?';
    })
  );
}

/* ── Superíndices y subíndices Unicode ── */
const SUP_MAP = ['⁰','¹','²','³','⁴','⁵','⁶','⁷','⁸','⁹'];
const SUB_MAP = ['₀','₁','₂','₃','₄','₅','₆','₇','₈','₉'];
const toSup = n => String(n).split('').map(d => SUP_MAP[+d]).join('');
const toSub = n => String(n).split('').map(d => SUB_MAP[+d]).join('');

/* ════════════════════════════════════════════════════════════════
   § 2. RENDERIZADO SVG
   ════════════════════════════════════════════════════════════════ */

const SVG_R = 128;   // radio del polígono
const SVG_CX = 0, SVG_CY = 0;

/** Colores de cada sector (1-based index). */
const SECTOR_COLORS = [
  '#c0392b',  // 1: rojo
  '#27ae60',  // 2: verde
  '#d4ac0d',  // 3: amarillo dorado
  '#2471a3',  // 4: azul
  '#7d3c98',  // 5: púrpura
  '#ca6f1e',  // 6: naranja
  '#16a085',  // 7: verde azulado
];

/** Calcula los vértices del polígono regular. Primer vértice apunta arriba. */
function polygonVertices(n, r) {
  r = r || SVG_R;
  return Array.from({ length: n }, (_, i) => {
    const a = - (2 * Math.PI * i / n) - Math.PI / 2;
    return { x: SVG_CX + r * Math.cos(a), y: SVG_CY + r * Math.sin(a) };
  });
}

/** Centro visual del sector posIdx (para colocar la etiqueta). */
function sectorCenter(posIdx, n, r) {
  // Calculamos la distancia hasta el borde recto según el número de lados 'n' (apotema)
  // y lo multiplicamos por un factor para que el número quede siempre adentro.
  r = r || (SVG_R * Math.cos(Math.PI / n) * 0.60);
  // Desplazamos el centro del sector a la mitad entre dos vértices
  const a = - (2 * Math.PI * posIdx / n) - Math.PI / 2 + Math.PI / n;
  return { x: SVG_CX + r * Math.cos(a), y: SVG_CY + r * Math.sin(a) };
}

/** Path SVG del sector (porción de "pizza") para la posición posIdx. */
function sectorPathD(posIdx, n, r) {
  r = r || SVG_R;
  const half = Math.PI / n;
  // Desplazamos el centro del sector para que sus esquinas (ca - half y ca + half) coincidan con los vértices del contorno
  const ca   = - (2 * Math.PI * posIdx / n) - Math.PI / 2 + Math.PI / n;
  const x1   = SVG_CX + r * Math.cos(ca - half);
  const y1   = SVG_CY + r * Math.sin(ca - half);
  const x2   = SVG_CX + r * Math.cos(ca + half);
  const y2   = SVG_CY + r * Math.sin(ca + half);
  // Dibujar línea recta en lugar de arco para formar un polígono en vez de círculo
  return `M ${SVG_CX},${SVG_CY} L ${x1},${y1} L ${x2},${y2} Z`;
}

/**
 * Renderiza el polígono con la permutación dada.
 * perm[posIdx] = número de sector (1-based) que ocupa esa posición.
 */
function renderPolygon(n, perm) {
  const NS = 'http://www.w3.org/2000/svg';
  const g  = id => document.getElementById(id);

  ['sectorsGroup','borderGroup','sectorLabels','vertexLabels','axesGroup']
    .forEach(id => { g(id).innerHTML = ''; });

  /* Ejes de reflexión (decorativos) */
  for (let j = 0; j < n; j++) {
    const a  = - (2 * Math.PI * j / n) - Math.PI / 2;
    const rr = SVG_R + 22;
    const ln = document.createElementNS(NS, 'line');
    ln.setAttribute('x1', SVG_CX + rr * Math.cos(a));
    ln.setAttribute('y1', SVG_CY + rr * Math.sin(a));
    ln.setAttribute('x2', SVG_CX - rr * Math.cos(a));
    ln.setAttribute('y2', SVG_CY - rr * Math.sin(a));
    ln.setAttribute('stroke', 'rgba(26,26,46,0.12)');
    ln.setAttribute('stroke-width', '1');
    ln.setAttribute('stroke-dasharray', '5 5');
    g('axesGroup').appendChild(ln);
  }

  /* Sectores */
  const fontSize = n <= 3 ? 24 : n === 4 ? 21 : n === 5 ? 18 : n === 6 ? 16 : 14;
  for (let posIdx = 0; posIdx < n; posIdx++) {
    const sn     = perm[posIdx];
    const color  = SECTOR_COLORS[(sn - 1) % SECTOR_COLORS.length];
    const center = sectorCenter(posIdx, n);

    const path = document.createElementNS(NS, 'path');
    path.setAttribute('d',            sectorPathD(posIdx, n));
    path.setAttribute('fill',         color);
    path.setAttribute('stroke',       'rgba(255,255,255,0.4)');
    path.setAttribute('stroke-width', '1.5');
    g('sectorsGroup').appendChild(path);

    const lbl = document.createElementNS(NS, 'text');
    lbl.setAttribute('x',                 center.x);
    lbl.setAttribute('y',                 center.y);
    lbl.setAttribute('text-anchor',       'middle');
    lbl.setAttribute('dominant-baseline', 'central');
    lbl.setAttribute('font-family',       "'Playfair Display', serif");
    lbl.setAttribute('font-size',         fontSize);
    lbl.setAttribute('font-weight',       '700');
    lbl.setAttribute('fill',              'rgba(255,255,255,0.95)');
    lbl.setAttribute('filter',            'drop-shadow(0 1px 3px rgba(0,0,0,0.35))');
    lbl.textContent = sn;
    g('sectorLabels').appendChild(lbl);
  }

  /* Borde del polígono */
  const verts = polygonVertices(n);
  const pts   = verts.map(v => `${v.x.toFixed(2)},${v.y.toFixed(2)}`).join(' ');
  const poly  = document.createElementNS(NS, 'polygon');
  poly.setAttribute('points',       pts);
  poly.setAttribute('fill',         'none');
  poly.setAttribute('stroke',       '#1a1a2e');
  poly.setAttribute('stroke-width', '2.5');
  poly.setAttribute('stroke-linejoin', 'round');
  g('borderGroup').appendChild(poly);

  /* Etiquetas de posición exterior */
  const labelR = SVG_R + 20;
  for (let posIdx = 0; posIdx < n; posIdx++) {
    const a   = - (2 * Math.PI * posIdx / n) - Math.PI / 2;
    const lbl = document.createElementNS(NS, 'text');
    lbl.setAttribute('x', SVG_CX + labelR * Math.cos(a));
    lbl.setAttribute('y', SVG_CY + labelR * Math.sin(a));
    lbl.setAttribute('text-anchor',       'middle');
    lbl.setAttribute('dominant-baseline', 'central');
    lbl.setAttribute('font-family',       "'JetBrains Mono', monospace");
    lbl.setAttribute('font-size',         '10');
    lbl.setAttribute('font-weight',       '600');
    lbl.setAttribute('fill',              '#9999bb');
    lbl.textContent = `p${posIdx + 1}`;
    g('vertexLabels').appendChild(lbl);
  }
}

/* ════════════════════════════════════════════════════════════════
   § 3. ANIMACIONES (GSAP)
   ════════════════════════════════════════════════════════════════ */

/**
 * Anima la transición entre estados del polígono.
 * - Rotación/identidad: giro angular suave.
 * - Reflexión: flip horizontal (scaleX).
 */
function animateTransform(fromEl, toEl, n, toPerm, onComplete) {
  const targets = ['sectorsGroup','sectorLabels'].map(id => document.getElementById(id));

  if (toEl.type === 'rotation' || toEl.type === 'identity') {
    /* Rotación natural: se gira la figura entera en el centro (SVG_CX y SVG_CY) */
    const fromK = (fromEl.type === 'rotation' || fromEl.type === 'identity')
                  ? parseInt(fromEl.id.replace('rot', '')) : 0;
    const toK   = parseInt(toEl.id.replace('rot', '')) || 0;
    // Si venimos de reflexión, no hay fromK angular simple. Calculamos en base al target final, para eso solo hacemos un relative.
    const steps = isNaN(fromK) ? toK : (toK - fromK);
    const deg   = -(360 / n) * steps; // Rotación en grados (antihoraria, matemática correcta)

    gsap.fromTo(targets,
      { rotation: 0, svgOrigin: `${SVG_CX} ${SVG_CY}` },
      {
        rotation:        deg,
        svgOrigin:       `${SVG_CX} ${SVG_CY}`,
        duration:        0.75,
        ease:            'power2.inOut',
        onComplete() {
          gsap.set(targets, { rotation: 0 });
          renderPolygon(n, toPerm);
          if (onComplete) onComplete();
        },
      }
    );
  } else {
    /* Reflexión (Traslación de intercambio): Para que sea más visual como sacar la pieza y colocarla del otro lado.
       Hacer un giro 3D sobre el eje Y (Flip) como si diera la vuelta en el espacio. */
    gsap.timeline({ onComplete: () => { if (onComplete) onComplete(); } })
      .to(targets,  { rotationY: 90, svgOrigin: `${SVG_CX} ${SVG_CY}`, duration: 0.35, ease: 'power1.in' })
      .call(()      => renderPolygon(n, toPerm))
      .to(targets,  { rotationY: 0, svgOrigin: `${SVG_CX} ${SVG_CY}`, duration: 0.35, ease: 'power1.out' });
  }
}

/* ════════════════════════════════════════════════════════════════
   § 4. ESTADO DE LA APLICACIÓN
   ════════════════════════════════════════════════════════════════ */

const App = {
  n:           3,
  group:       [],
  currentPerm: [],
  currentEl:   null,
  composeA:    null,
  composeB:    null,
  pickMode:    null,      // null | 'A' | 'B'
  animating:   false,
};

/** Inicializa la app para n lados. */
function init(n) {
  App.n           = n;
  App.group       = generateGroup(n);
  App.currentPerm = identity(n);
  App.currentEl   = App.group[0];  // e
  App.composeA    = null;
  App.composeB    = null;
  App.pickMode    = null;
  App.animating   = false;

  renderPolygon(n, App.currentPerm);
  buildTransformButtons();
  buildGroupTable();
  refreshMatrix(App.currentEl);
  refreshInfoPanel(App.currentEl);
  refreshStateBar();
  refreshComposeSlots();
  refreshGroupDesc();

  // Cayley table & graph
  if (typeof Cayley !== 'undefined') {
    Cayley.init(n);
    const nSub = document.getElementById('cayleyNSub');
    if (nSub) nSub.textContent = n;
  }
}

/* ════════════════════════════════════════════════════════════════
   § 5. BOTONES DE TRANSFORMACIÓN
   ════════════════════════════════════════════════════════════════ */

function buildTransformButtons() {
  const rotDiv = document.getElementById('rotationBtns');
  const refDiv = document.getElementById('reflectionBtns');
  rotDiv.innerHTML = '';
  refDiv.innerHTML = '';

  App.group.forEach(el => {
    const btn = document.createElement('button');
    btn.className   = 'trans-btn';
    btn.dataset.id  = el.id;
    btn.innerHTML   = `<span>${el.name}</span><span class="btn-perm">${el.perm.join('')}</span>`;
    btn.addEventListener('click', () => onTransformClick(el, btn));
    (el.type === 'reflection' ? refDiv : rotDiv).appendChild(btn);
  });
}

function allTransBtns() {
  return document.querySelectorAll('.trans-btn');
}

function clearBtnHighlights() {
  allTransBtns().forEach(b => b.classList.remove('active-compose-a','active-compose-b'));
}

/** Click en botón de transformación: aplica o asigna A/B según pickMode. */
function onTransformClick(el) {
  if (App.animating) return;

  if (App.pickMode === 'A') {
    App.composeA = el;
    App.pickMode = null;
    clearBtnHighlights();
    allTransBtns().forEach(b => {
      if (b.dataset.id === el.id) b.classList.add('active-compose-a');
    });
    refreshComposeSlots();
    document.getElementById('composeBtn').disabled = !(App.composeA && App.composeB);
    showHint('A asignada. Ahora clic en slot B para asignar B.');
    return;
  }

  if (App.pickMode === 'B') {
    App.composeB = el;
    App.pickMode = null;
    clearBtnHighlights();
    allTransBtns().forEach(b => {
      if (b.dataset.id === App.composeA?.id) b.classList.add('active-compose-a');
      if (b.dataset.id === el.id)            b.classList.add('active-compose-b');
    });
    refreshComposeSlots();
    document.getElementById('composeBtn').disabled = false;
    showHint('B asignada. Presiona "Componer A∘B".');
    return;
  }

  // Sin modo pick: aplicar directamente sobre el estado actual
  applyElement(el);
}

/** Aplica una transformación sobre el estado actual de forma absoluta (no acumulativa). */
function applyElement(el) {
  if (App.animating) return;
  App.animating = true;

  const prevEl  = App.currentEl;
  const newPerm = el.perm;
  const newEl   = el;

  animateTransform(prevEl, el, App.n, newPerm, () => {
    App.currentPerm = newPerm;
    App.currentEl   = newEl;
    App.animating   = false;
    renderPolygon(App.n, newPerm);
    refreshMatrix(newEl);
    refreshInfoPanel(newEl);
    refreshStateBar();
  });
}

/* ════════════════════════════════════════════════════════════════
   § 6. COMPOSICIÓN
   ════════════════════════════════════════════════════════════════ */

/** Ejecuta la composición A∘B con animación secuencial. */
function doCompose() {
  const { composeA: A, composeB: B, group, n } = App;
  if (!A || !B || App.animating) return;

  const afterA  = A.perm;                   // resultado de aplicar A a identidad
  const afterAB = compose(afterA, B.perm);  // resultado de aplicar B sobre A
  const resultEl = findElement(group, afterAB);

  // Mostrar resultado textual en panel
  const nameRes = resultEl ? resultEl.name : '?';
  document.getElementById('resultEq').innerHTML =
    `${A.name} ∘ ${B.name} = <strong>${nameRes}</strong>`;
  document.getElementById('resultMatrix').innerHTML = matrixHTML(afterAB, n);
  document.getElementById('composeResult').style.display = 'block';

  // Animar secuencialmente desde la identidad
  App.animating   = true;
  App.currentPerm = identity(n);
  App.currentEl   = group[0];
  renderPolygon(n, App.currentPerm);

  // Paso 1: animar A
  animateTransform(group[0], A, n, afterA, () => {
    App.currentPerm = [...afterA];
    App.currentEl   = A;
    renderPolygon(n, afterA);
    refreshMatrix(A);
    refreshInfoPanel(A);
    refreshStateBar();

    // Paso 2: animar B sobre el resultado de A
    setTimeout(() => {
      animateTransform(A, B, n, afterAB, () => {
        App.currentPerm = afterAB;
        App.currentEl   = resultEl || { id:'_res', name: nameRes, perm: afterAB, type: B.type };
        App.animating   = false;
        renderPolygon(n, afterAB);
        refreshMatrix(App.currentEl);
        refreshInfoPanel(App.currentEl);
        refreshStateBar();

        /* Resaltar en la tabla de composición */
        if (resultEl) {
          document.querySelectorAll('.group-table td').forEach(td => td.classList.remove('cell-highlight', 'cell-active'));
          document.querySelectorAll('.group-table th').forEach(th => th.classList.remove('col-highlight', 'row-highlight'));

          const targetTd = document.querySelector(`.group-table td[data-col="${B.id}"][data-row="${A.id}"]`);
          if (targetTd) {
            document.querySelectorAll(`.group-table th[data-id="${B.id}"]`).forEach(th => th.classList.add('col-highlight'));
            document.querySelectorAll(`.group-table th[data-id="${A.id}"]`).forEach(th => th.classList.add('row-highlight'));
            document.querySelectorAll(`.group-table td[data-col="${B.id}"]`).forEach(td => td.classList.add('cell-highlight'));
            document.querySelectorAll(`.group-table td[data-row="${A.id}"]`).forEach(td => td.classList.add('cell-highlight'));
            targetTd.classList.add('cell-active');
          }
        }
      });
    }, 380);
  });
}

function clearCompose() {
  App.composeA = null;
  App.composeB = null;
  App.pickMode = null;
  clearBtnHighlights();
  refreshComposeSlots();
  document.getElementById('composeBtn').disabled            = true;
  document.getElementById('composeResult').style.display   = 'none';
}

function refreshComposeSlots() {
  document.getElementById('slotAVal').textContent = App.composeA ? App.composeA.name : '—';
  document.getElementById('slotBVal').textContent = App.composeB ? App.composeB.name : '—';
}

/* ════════════════════════════════════════════════════════════════
   § 7. ACTUALIZACIÓN DE PANELES
   ════════════════════════════════════════════════════════════════ */

function refreshStateBar() {
  const n   = App.n;
  const inp = Array.from({ length: n }, (_, i) => i + 1).join('');
  const out = App.currentPerm.join('');
  const el  = App.currentEl;
  const disp = document.getElementById('statePermDisplay');
  disp.textContent = `${el ? el.name : '?'} : ${inp} → ${out}`;
  // Micro-animación de confirmación
  disp.classList.remove('updated');
  void disp.offsetWidth;
  disp.classList.add('updated');
}

function refreshMatrix(el) {
  document.getElementById('matrixTitle').textContent = el ? el.name : '';
  document.getElementById('matrixBody').innerHTML    = el ? matrixHTML(el.perm, App.n) : '';
}

function matrixHTML(perm, n) {
  const top    = Array.from({ length: n }, (_, i) => i + 1);
  const topHML = top.map(v  => `<span class="matrix-num top">${v}</span>`).join('');
  const botHML = perm.map(v => `<span class="matrix-num bot">${v}</span>`).join('');
  return `
    <div class="matrix-row">
      <span class="matrix-bracket">(</span>
      <div class="matrix-inner">
        <div class="matrix-num-row">${topHML}</div>
        <div class="matrix-divider"></div>
        <div class="matrix-num-row">${botHML}</div>
      </div>
      <span class="matrix-bracket">)</span>
    </div>`;
}

function refreshInfoPanel(el) {
  const n     = App.n;
  const NSUB  = toSub(n);
  const order = 2 * n;
  const TYPE  = { identity: 'Identidad', rotation: 'Rotación', reflection: 'Reflexión' };

  document.getElementById('infoGroup').textContent  = `D${NSUB}`;
  document.getElementById('infoOrder').textContent  = `|D${NSUB}| = ${order}`;
  document.getElementById('infoName').textContent   = el ? el.name : '—';
  document.getElementById('infoType').textContent   = el ? (TYPE[el.type] || '—') : '—';
  document.getElementById('infoInput').textContent  = Array.from({length:n},(_,i)=>i+1).join(' ');
  document.getElementById('infoOutput').textContent = App.currentPerm.join(' ');
  document.getElementById('nSub').textContent       = n;

  if (el) refreshPedagogy(el);
}

function refreshPedagogy(el) {
  const n   = App.n;
  const inp = Array.from({ length: n }, (_, i) => i + 1).join(' ');
  const out = App.currentPerm.join(' ');
  let   txt = '';

  if (el.type === 'identity') {
    txt = `La <strong>identidad e</strong> no modifica ningún sector.
           Entrada: [${inp}] → Salida: [${out}].
           El polígono queda exactamente en su posición original.`;
  } else if (el.type === 'rotation') {
    const k = parseInt(el.id.replace('rot', ''));
    txt = `La <strong>rotación ${el.name}</strong> desplaza cada sector
           ${k} posición(es) cíclicamente hacia la derecha.
           Entrada: [${inp}] → Salida: [${out}].
           La fila inferior de la matriz indica qué sector ocupa cada posición.`;
  } else {
    const j = parseInt(el.id.replace('ref', ''));
    txt = `La <strong>reflexión ${el.name}</strong> voltea el polígono
           sobre su eje de simetría correspondiente.
           Entrada: [${inp}] → Salida: [${out}].
           La fila inferior muestra la permutación resultado del espejo.`;
  }

  document.getElementById('pedText').innerHTML = txt;
}

function refreshGroupDesc() {
  const n    = App.n;
  const NSUB = toSub(n);
  const POLY = { 3: 'triángulo equilátero', 4: 'cuadrado', 5: 'pentágono regular', 6: 'hexágono regular', 7: 'heptágono regular' };
  document.getElementById('groupDesc').innerHTML =
    `El grupo diédrico <strong>D${NSUB}</strong> tiene <strong>${2*n} elementos</strong>:
     ${n} rotaciones y ${n} reflexiones.
     Describe todas las simetrías del ${POLY[n] || 'polígono regular'}.`;
}

/* ════════════════════════════════════════════════════════════════
   § 8. TABLA DE COMPOSICIÓN
   ════════════════════════════════════════════════════════════════ */

function buildGroupTable() {
  const { group } = App;
  const tableEl   = document.getElementById('groupTable');
  const compTable = buildTable(group);
  const idMap     = Object.fromEntries(group.map(el => [el.id, el]));

  tableEl.innerHTML = '';

  /* Encabezado: columnas = B (segundo aplicado) */
  const thead  = document.createElement('thead');
  const hRow   = document.createElement('tr');
  const corner = document.createElement('th');
  corner.className   = 'corner-cell';
  corner.textContent = 'A∘B';
  hRow.appendChild(corner);

  group.forEach(el => {
    const th = document.createElement('th');
    th.textContent = el.name;
    th.dataset.id  = el.id;
    hRow.appendChild(th);
  });
  thead.appendChild(hRow);
  tableEl.appendChild(thead);

  /* Cuerpo: filas = A (primero aplicado) */
  const tbody = document.createElement('tbody');
  group.forEach((rowEl, rIdx) => {
    const tr = document.createElement('tr');
    const th = document.createElement('th');
    th.textContent = rowEl.name;
    th.dataset.id  = rowEl.id;
    tr.appendChild(th);

    group.forEach((colEl, cIdx) => {
      const resId = compTable[rIdx][cIdx];
      const resEl = idMap[resId];
      const td    = document.createElement('td');
      td.textContent = resEl ? resEl.name : '?';
      td.dataset.row = rowEl.id;
      td.dataset.col = colEl.id;
      td.dataset.res = resId;
      td.addEventListener('click', () => onTableClick(rowEl, colEl, resEl, td));
      tr.appendChild(td);
    });

    tbody.appendChild(tr);
  });
  tableEl.appendChild(tbody);
}

function onTableClick(rowEl, colEl, resEl, clickedTd) {
  /* Limpiar highlights previos */
  document.querySelectorAll('.group-table td')
    .forEach(td => td.classList.remove('cell-highlight','cell-active'));
  document.querySelectorAll('.group-table th')
    .forEach(th => th.classList.remove('col-highlight','row-highlight'));

  /* Resaltar columna B y fila A */
  document.querySelectorAll(`.group-table th[data-id="${colEl.id}"]`)
    .forEach(th => th.classList.add('col-highlight'));
  document.querySelectorAll(`.group-table th[data-id="${rowEl.id}"]`)
    .forEach(th => th.classList.add('row-highlight'));
  document.querySelectorAll(`.group-table td[data-col="${colEl.id}"]`)
    .forEach(td => td.classList.add('cell-highlight'));
  document.querySelectorAll(`.group-table td[data-row="${rowEl.id}"]`)
    .forEach(td => td.classList.add('cell-highlight'));
  clickedTd.classList.add('cell-active');

  if (!resEl) return;

  /* Actualizar estado visual */
  App.currentPerm = resEl.perm;
  App.currentEl   = resEl;
  renderPolygon(App.n, resEl.perm);
  refreshMatrix(resEl);
  refreshStateBar();

  /* Actualizar panel de info */
  document.getElementById('infoName').textContent   = resEl.name;
  const TYPE = { identity:'Identidad', rotation:'Rotación', reflection:'Reflexión' };
  document.getElementById('infoType').textContent   = TYPE[resEl.type] || '—';
  document.getElementById('infoOutput').textContent = resEl.perm.join(' ');

  /* Texto pedagógico */
  document.getElementById('pedText').innerHTML =
    `Celda <strong>${rowEl.name} ∘ ${colEl.name}</strong>:<br>
     Primero se aplica <strong>${rowEl.name}</strong> (fila = A),
     luego <strong>${colEl.name}</strong> (columna = B).<br>
     Resultado: <strong>${resEl.name}</strong> → [${resEl.perm.join(' ')}].`;

  /* Rellenar slots de composición con A y B de la tabla */
  App.composeA = rowEl;
  App.composeB = colEl;
  refreshComposeSlots();
  clearBtnHighlights();
  allTransBtns().forEach(b => {
    if (b.dataset.id === rowEl.id) b.classList.add('active-compose-a');
    if (b.dataset.id === colEl.id) b.classList.add('active-compose-b');
  });
  document.getElementById('composeBtn').disabled = false;
}

/* ════════════════════════════════════════════════════════════════
   § 9. UTILIDADES UI
   ════════════════════════════════════════════════════════════════ */

const HINT_DEFAULT = 'Selecciona A y luego B → se aplica A primero, luego B';

function showHint(msg) {
  const hint = document.querySelector('.compose-hint');
  hint.style.color = 'var(--accent)';
  hint.textContent = msg;
  setTimeout(() => { hint.style.color = ''; hint.textContent = HINT_DEFAULT; }, 3200);
}

/* ════════════════════════════════════════════════════════════════
   § 10. EVENTOS Y ARRANQUE
   ════════════════════════════════════════════════════════════════ */

document.addEventListener('DOMContentLoaded', () => {

  /* Selector de figura */
  document.getElementById('polySelector').addEventListener('click', e => {
    const btn = e.target.closest('.poly-btn');
    if (!btn) return;
    document.querySelectorAll('.poly-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    init(parseInt(btn.dataset.n));
  });

  /* Restablecer identidad */
  document.getElementById('resetBtn').addEventListener('click', () => {
    if (App.animating) return;
    App.currentPerm = identity(App.n);
    App.currentEl   = App.group[0];
    renderPolygon(App.n, App.currentPerm);
    refreshMatrix(App.currentEl);
    refreshInfoPanel(App.currentEl);
    refreshStateBar();
    clearCompose();
    document.querySelectorAll('.group-table td')
      .forEach(td => td.classList.remove('cell-highlight','cell-active'));
    document.querySelectorAll('.group-table th')
      .forEach(th => th.classList.remove('col-highlight','row-highlight'));
  });

  /* Slots de composición: activar pickMode */
  document.getElementById('slotA').addEventListener('click', () => {
    App.pickMode = 'A';
    showHint('→ Clic en una transformación del panel izquierdo para asignar A.');
  });

  document.getElementById('slotB').addEventListener('click', () => {
    if (!App.composeA) {
      showHint('→ Primero asigna A (clic en el slot A).');
      return;
    }
    App.pickMode = 'B';
    showHint('→ Clic en una transformación del panel izquierdo para asignar B.');
  });

  /* Botón Componer */
  document.getElementById('composeBtn').addEventListener('click', doCompose);

  /* Botón Limpiar composición */
  document.getElementById('clearComposeBtn').addEventListener('click', clearCompose);

  /* Arranque inicial con triángulo (n=3) */
  init(3);
});
