// app.js - Honeycomb UI plain JS version with Popmotion springs and pointer drag.
// Requires popmotion global: popmotion.spring, popmotion.value

// ---------- initial data ----------
const initialData = [
  { id: 1, label: "Активность", img: null },
  { id: 2, label: "Погода", img: null },
  { id: 3, label: "Музыка", img: null },
  { id: 4, label: "Календарь", img: null },
  { id: 5, label: "Сон", img: null },
  { id: 6, label: "Кошелек", img: null },
  { id: 7, label: "Карты", img: null },
  { id: 8, label: "Настройки", img: null },
  { id: 9, label: "Контакты", img: null },
  { id: 10, label: "Тренировка", img: null },
];

let items = initialData.map((d, i) => ({ ...d, id: d.id || (i+1) }));
let selectedId = null;
let draggingId = null;

const container = document.getElementById('honeycomb-container');
const svg = document.getElementById('canvas');

const addBtn = document.getElementById('add-btn');
const removeBtn = document.getElementById('remove-btn');
const sizeRange = document.getElementById('size-range');

const editor = document.getElementById('editor-panel');
const labelInput = document.getElementById('label-input');
const closeEditorBtn = document.getElementById('close-editor');

let cellSize = +sizeRange.value; // diameter
let gap = 8;

// ---------- compute honeycomb positions ----------
function computeHoneycombPositions(count, cellSize, gap, width) {
  const positions = [];
  const effective = cellSize + gap;
  // number of columns that fit into width approximately
  const cols = Math.max(1, Math.floor((width - gap) / effective));
  const vSpacing = (Math.sqrt(3)/2) * effective; // vertical step for hex grid

  let placed = 0;
  let row = 0;
  while (placed < count) {
    const isOffset = row % 2 === 1;
    const itemsInRow = cols - (isOffset && cols>1 ? 1 : 0);
    for (let c = 0; c < itemsInRow && placed < count; c++) {
      const x = gap + c * effective + (isOffset ? effective/2 : 0) + cellSize/2;
      const y = gap + row * vSpacing + cellSize/2;
      positions.push({ x, y });
      placed++;
    }
    row++;
  }
  return positions;
}

// ---------- rendering ----------
function render() {
  // clear svg
  while (svg.firstChild) svg.removeChild(svg.firstChild);

  // set viewBox to match container dims
  const width = container.clientWidth;
  const height = container.clientHeight;
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);

  const positions = computeHoneycombPositions(items.length, cellSize, gap, width);

  // create groups
  items.forEach((it, idx) => {
    const pos = positions[idx];
    it.targetX = pos.x;
    it.targetY = pos.y;
    if (typeof it.x === 'undefined') { it.x = pos.x; it.y = pos.y; it.scale = 1; }

    const g = document.createElementNS('http://www.w3.org/2000/svg','g');
    g.classList.add('app-g');
    g.setAttribute('data-id', it.id);
    g.setAttribute('transform', `translate(${it.x}, ${it.y})`);
    svg.appendChild(g);

    // circle
    const circ = document.createElementNS('http://www.w3.org/2000/svg','circle');
    circ.classList.add('app-circle');
    circ.setAttribute('r', cellSize/2);
    // simple colorful fill (by id)
    const hue = (it.id * 37) % 360;
    circ.setAttribute('fill', `hsl(${hue},65%,55%)`);
    g.appendChild(circ);

    // image (if exists)
    if (it.img) {
      const img = document.createElementNS('http://www.w3.org/2000/svg','image');
      img.classList.add('app-image');
      img.setAttributeNS('http://www.w3.org/1999/xlink','href', it.img);
      img.setAttribute('x', -cellSize/2);
      img.setAttribute('y', -cellSize/2);
      img.setAttribute('width', cellSize);
      img.setAttribute('height', cellSize);
      g.appendChild(img);
    } else {
      // small label inside if no image
      const txt = document.createElementNS('http://www.w3.org/2000/svg','text');
      txt.classList.add('app-label');
      txt.setAttribute('x', 0);
      txt.setAttribute('y', 0);
      txt.textContent = it.label;
      g.appendChild(txt);
    }

    // small upload button via foreignObject
    const fo = document.createElementNS('http://www.w3.org/2000/svg','foreignObject');
    fo.setAttribute('x', cellSize/2 - 34);
    fo.setAttribute('y', cellSize/2 - 26);
    fo.setAttribute('width', 30);
    fo.setAttribute('height', 24);
    const div = document.createElement('div');
    div.setAttribute('xmlns','http://www.w3.org/1999/xhtml');
    div.innerHTML = `<input class="upload-hidden" accept="image/*" type="file" style="display:none"/><button class="upload-btn">img</button>`;
    fo.appendChild(div);
    g.appendChild(fo);

    // store refs
    it._g = g;
    it._circle = circ;

    // event handlers
    g.addEventListener('pointerdown', onPointerDown);
    g.addEventListener('click', (ev) => {
      ev.stopPropagation();
      selectItem(it.id);
    });

    // upload flow
    const btn = div.querySelector('.upload-btn');
    const fileInput = div.querySelector('.upload-hidden');
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      fileInput.click();
    });
    fileInput.addEventListener('change', (e) => {
      const f = e.target.files[0];
      if (!f) return;
      const url = URL.createObjectURL(f);
      it.img = url;
      render(); // full rerender to include image
    });
  });

  // click outside to deselect
  svg.addEventListener('click', (e) => {
    selectItem(null);
  });

  // apply selection scaling
  applySelectionScales();
}

// ---------- selection and spring scale ----------
function selectItem(id) {
  selectedId = id;
  removeBtn.disabled = !selectedId;
  if (selectedId) {
    editor.classList.remove('hidden');
    labelInput.value = (items.find(x => x.id === selectedId) || {}).label || '';
  } else {
    editor.classList.add('hidden');
  }
  applySelectionScales();
}

labelInput.addEventListener('input', () => {
  if (!selectedId) return;
  const it = items.find(x => x.id === selectedId);
  if (!it) return;
  it.label = labelInput.value;
  render(); // re-render so text updates
});
closeEditorBtn.addEventListener('click', () => selectItem(null));

function applySelectionScales() {
  items.forEach(it => {
    const targetScale = (selectedId === null) ? 1 : (it.id === selectedId ? 1.28 : 0.82);
    springAnimateScale(it, targetScale);
  });
}

function springAnimateScale(item, toScale) {
  // use popmotion spring to animate item.scale and apply transform
  if (!item._g) return;
  const from = item.scale || 1;
  const val = popmotion.value(from, v => {
    item.scale = v;
    applyTransformToGroup(item);
  });
  popmotion.spring({ from, to: toScale, stiffness: 300, damping: 24 }).start(val);
}

// apply transform string to group (position + scale)
function applyTransformToGroup(item) {
  if (!item._g) return;
  const x = item.x != null ? item.x : item.targetX;
  const y = item.y != null ? item.y : item.targetY;
  const s = item.scale || 1;
  item._g.setAttribute('transform', `translate(${x}, ${y}) scale(${s})`);
}

// ---------- pointer drag handlers ----------
let activePointer = null;
let pointerStart = null;
let origPos = null;

function onPointerDown(e) {
  e.stopPropagation();
  const g = e.currentTarget;
  const id = +g.getAttribute('data-id');
  draggingId = id;
  activePointer = e.pointerId;
  pointerStart = { x: e.clientX, y: e.clientY };
  const it = items.find(x => x.id === id);
  origPos = { x: it.x, y: it.y };

  g.setPointerCapture(activePointer);

  // bring to front visually
  svg.appendChild(g);

  // increase slightly while dragging
  springAnimateScale(it, 1.06);

  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
}

function onPointerMove(e) {
  if (!activePointer || e.pointerId !== activePointer) return;
  const dx = e.clientX - pointerStart.x;
  const dy = e.clientY - pointerStart.y;
  const it = items.find(x => x.id === draggingId);
  it.x = origPos.x + dx;
  it.y = origPos.y + dy;
  applyTransformToGroup(it);
}

function onPointerUp(e) {
  if (!activePointer || e.pointerId !== activePointer) return;
  const it = items.find(x => x.id === draggingId);
  try { const g = it._g; g.releasePointerCapture(activePointer); } catch (err) {}
  activePointer = null;
  window.removeEventListener('pointermove', onPointerMove);
  window.removeEventListener('pointerup', onPointerUp);

  // snap: find nearest target cell
  const width = container.clientWidth;
  const positions = computeHoneycombPositions(items.length, cellSize, gap, width);
  // compute distances
  let bestIdx = 0;
  let bestDist = Infinity;
  positions.forEach((p, idx) => {
    const d = Math.hypot(it.x - p.x, it.y - p.y);
    if (d < bestDist) { bestDist = d; bestIdx = idx; }
  });

  // remove dragged from items and reinsert at bestIdx
  const rest = items.filter(x => x.id !== draggingId);
  const newArr = [...rest.slice(0,bestIdx), it, ...rest.slice(bestIdx)];
  items = newArr.map((el, idx) => {
    el.targetX = positions[idx].x;
    el.targetY = positions[idx].y;
    return el;
  });

  // animate all items to targets
  items.forEach((el) => {
    animateToPosition(el, el.targetX, el.targetY);
  });

  draggingId = null;
  // restore selection scales
  applySelectionScales();
}

function animateToPosition(item, tx, ty) {
  // animate item.x/item.y via popmotion
  const fromX = item.x || tx;
  const fromY = item.y || ty;
  const xVal = popmotion.value(fromX, v => { item.x = v; applyTransformToGroup(item); });
  const yVal = popmotion.value(fromY, v => { item.y = v; applyTransformToGroup(item); });

  popmotion.spring({ from: fromX, to: tx, stiffness: 220, damping: 26 }).start(xVal);
  popmotion.spring({ from: fromY, to: ty, stiffness: 220, damping: 26 }).start(yVal);
}

// ---------- controls ----------
addBtn.addEventListener('click', () => {
  const newid = Date.now();
  items.push({ id: newid, label: `New ${items.length+1}`, img: null });
  render();
});
removeBtn.addEventListener('click', () => {
  if (!selectedId) return;
  items = items.filter(x => x.id !== selectedId);
  selectedId = null;
  removeBtn.disabled = true;
  render();
});
sizeRange.addEventListener('input', (e) => {
  cellSize = +e.target.value;
  render();
});

// initial render
window.addEventListener('resize', () => render());
render();
