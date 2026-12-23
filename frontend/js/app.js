function getRamSize(c) { return !c ? 0 : (c.ramSize || (c.id === 'ram8' ? 8 : 0)); }
'use strict';
const $ = id => document.getElementById(id), L = Logic;
const groups = {
  1: 'Project 01 · Lógica combinacional',
  2: 'Project 02 · Aritmética digital',
  3: 'Project 03 · Lógica sequencial',
};

let circuit;
let state = { clk: 0, q: null, cycle: 0, pending: null, mem: {}, pendingMem: null, lastEdge: { clk_prev: 0, clk: 0, q_prev: null } };

const bin = (v, w) => v === null ? 'X' : v.toString(2).padStart(w, '0');
const format = (v, w) => v === null ? 'X' : w === 1 ? String(v) : bin(v, w);

function parse(raw, width) {
  raw = raw.trim();
  if (!/^(?:-?\d+|0x[0-9a-f]+|0b[01]+)$/i.test(raw)) {
    throw Error('Use um inteiro decimal, 0x hexadecimal ou 0b binário.');
  }
  const n = Number(raw), min = width === 16 ? -32768 : 0;
  if (!Number.isSafeInteger(n) || n < min || n >= 2 ** width) {
    throw Error(`Valor fora do intervalo ${min} a ${2 ** width - 1}.`);
  }
  return n < 0 ? n + 2 ** width : n;
}

function read() {
  return Object.fromEntries(circuit.inputs.map(f => [f.name, parse($('in-' + f.name).value, f.width)]));
}

function getOutputs(v) {
  return circuit.run ? circuit.run(v) : [{ name: 'Q', width: 1, value: state.q }];
}

function resetHdlBanner() {
  $('hdlTitle').textContent = `BACKEND HDL · ${circuit.name.toUpperCase()}`;
  $('hdlMeta').textContent = `${circuit.rtlPath} · ${circuit.endpoint}`;
  $('hdlBadge').className = 'hdl-badge';
  $('hdlBadge').textContent = '';
  $('hdlStatus').textContent = 'Modelo JavaScript (prévia). Execute o HDL para validar as entradas atuais no iverilog/vvp.';
}

function select(id) {
  circuit = Circuits.find(c => c.id === id);
  state = { clk: 0, q: null, cycle: 0, pending: null, mem: {}, pendingMem: null, lastEdge: { clk_prev: 0, clk: 0, q_prev: null } };
  document.querySelectorAll('nav button').forEach(b => b.setAttribute('aria-current', String(b.dataset.id === id)));
  $('chapter').textContent = groups[circuit.group];
  $('name').textContent = circuit.name;
  $('rtlPath').textContent = circuit.rtlPath;
  $('description').textContent = circuit.description;
  $('formula').textContent = circuit.formula;
  $('preset').hidden = id !== 'alu';
  $('clock').hidden = !!circuit.run;
  $('inputs').replaceChildren();

  for (const f of circuit.inputs) {
    const div = document.createElement('div');
    div.className = 'field';
    const label = document.createElement('label');
    label.htmlFor = 'in-' + f.name;
    label.textContent = f.name + (f.width > 1 ? ` · ${f.width} bits` : '');
    div.append(label);
    const el = document.createElement(f.width <= 3 ? 'select' : 'input');
    el.id = label.htmlFor;
    if (f.width <= 3) {
      for (let n = 0; n < 2 ** f.width; n++) el.add(new Option(bin(n, f.width), String(n)));
    } else {
      el.type = 'text'; el.autocomplete = 'off'; el.spellcheck = false;
    }
    el.value = f.value;
    el.addEventListener('input', () => {
      if (!circuit.run) {
        state.lastEdge = { clk_prev: state.clk, clk: state.clk, q_prev: state.q };
      }
      update();
    });
    div.append(el);
    $('inputs').append(div);
  }
  update();
}

function text(x, y, s, anchor = 'middle') { return `<text x="${x}" y="${y}" text-anchor="${anchor}">${s}</text>`; }
function wire(x1, y1, x2, y2, v) { return `<path class="wire${v === 1 ? ' on' : ''}" d="M${x1} ${y1} H${(x1 + x2) / 2} V${y2} H${x2}"/>`; }
function box(x, y, w, h, name, value = '') {
  return `<rect class="block" x="${x}" y="${y}" width="${w}" height="${h}" rx="6"/>` +
    text(x + w / 2, y + h / 2 - (value !== '' ? 8 : -4), name) +
    (value !== '' ? text(x + w / 2, y + h / 2 + 12, value) : '');
}

function draw(v, out) {
  const svg = $('diagram');
  let s = '', h = 250;
  if (circuit.id === 'half' || circuit.id === 'full') {
    const full = circuit.id === 'full', r = L.halfAdder(v.A, v.B);
    if (full) {
      const t = L.halfAdder(r.sum, v.CIN); h = 285;
      s += text(12, 35, `A=${v.A}`, 'start') + text(12, 70, `B=${v.B}`, 'start') + text(12, 150, `CIN=${v.CIN}`, 'start');
      s += wire(60, 31, 100, 45, v.A) + wire(60, 66, 100, 75, v.B) + box(100, 25, 135, 75, 'Half Adder 1', `S=${r.sum} C=${r.carry}`);
      s += wire(235, 45, 300, 120, r.sum) + wire(75, 146, 300, 150, v.CIN) + box(300, 100, 135, 75, 'Half Adder 2', `S=${t.sum} C=${t.carry}`);
      s += wire(435, 120, 490, 120, t.sum) + text(500, 124, `SUM=${t.sum}`, 'start');
      s += `<path class="wire${r.carry ? ' on' : ''}" d="M235 80 H255 V215 H300"/>` +
        `<path class="wire${t.carry ? ' on' : ''}" d="M435 150 H450 V185 H280 V235 H300"/>` +
        box(300, 195, 135, 60, 'OR', out[1].value) + wire(435, 215, 490, 215, out[1].value) + text(500, 219, `COUT=${out[1].value}`, 'start');
    } else {
      s += text(15, 44, `A=${v.A}`, 'start') + text(15, 100, `B=${v.B}`, 'start') +
        wire(70, 40, 230, 55, v.A) + wire(70, 96, 230, 80, v.B) +
        wire(70, 40, 230, 165, v.A) + wire(70, 96, 230, 190, v.B) +
        box(230, 35, 140, 65, 'XOR', r.sum) + box(230, 145, 140, 65, 'AND', r.carry) +
        wire(370, 67, 480, 67, r.sum) + wire(370, 177, 480, 177, r.carry) +
        text(490, 71, `SUM=${r.sum}`, 'start') + text(490, 181, `CARRY=${r.carry}`, 'start');
    }
  } else if (!circuit.run) {
    const d = circuit.id === 'dff' ? v.D : v.LOAD ? v.IN : state.q;
    if (getRamSize(circuit) > 0) {
      const sz = getRamSize(circuit);
      const bits = Math.round(Math.log2(sz));
      const addr = (v.ADDRESS ?? 0) & (sz - 1);
      const qVal = (state.mem && (addr in state.mem)) ? state.mem[addr] : null;
      const qStr = format(qVal, 16);
      s += text(15, 45, `IN=${v.IN}`, 'start') +
        text(15, 80, `LOAD=${v.LOAD}`, 'start') +
        text(15, 115, `ADDR[${bits}]=${addr}`, 'start') +
        wire(125, 40, 220, 50, v.IN) +
        wire(125, 75, 220, 75, v.LOAD) +
        wire(125, 110, 220, 100, addr) +
        box(220, 30, 220, 90, circuit.name, `RAM[${addr}]=${qStr}`) +
        wire(440, 75, 495, 75, qVal) +
        text(505, 79, `OUT=${qStr}`, 'start');
    } else if (circuit.id === 'pc') {
      const qStr = format(state.q, 16);
      s += text(15, 38, `IN=${v.IN}`, 'start') +
        text(15, 68, `LOAD=${v.LOAD}`, 'start') +
        text(15, 98, `INC=${v.INC}`, 'start') +
        text(15, 128, `RESET=${v.RESET}`, 'start') +
        wire(110, 34, 220, 44, v.IN) +
        wire(110, 64, 220, 64, v.LOAD) +
        wire(110, 94, 220, 84, v.INC) +
        wire(110, 124, 220, 104, v.RESET) +
        box(220, 30, 220, 90, 'PC (16-bit)', `OUT=${qStr}`) +
        wire(440, 75, 495, 75, state.q) +
        text(505, 79, `OUT=${qStr}`, 'start');
    } else if (circuit.id === 'bit' || circuit.id === 'register') {
      s += text(15, 45, `IN=${v.IN}`, 'start') + text(15, 90, `LOAD=${v.LOAD}`, 'start') +
        wire(85, 40, 180, 55, v.IN) + wire(85, 85, 180, 90, v.LOAD) +
        box(180, 35, 110, 85, 'MUX', `D=${format(d, 1)}`) + wire(290, 75, 345, 75, d) +
        box(345, 35, 110, 85, 'DFF', `Q=${format(state.q, 1)}`) + wire(455, 75, 500, 75, state.q) +
        text(510, 79, `Q=${format(state.q, 1)}`, 'start');
      s += `<path class="wire${state.q === 1 ? ' on' : ''}" d="M475 75 V170 H155 V110 H180"/>` + text(305, 191, 'realimentação Q');
    } else {
      s += text(25, 65, `D=${v.D}`, 'start') + wire(85, 60, 345, 75, v.D) +
        box(345, 35, 110, 85, 'DFF', `Q=${format(state.q, 1)}`) + wire(455, 75, 500, 75, state.q) +
        text(510, 79, `Q=${format(state.q, 1)}`, 'start');
    }
    s += text(240, 230, `CLK=${state.clk}`) + `<path class="wire${state.clk ? ' on' : ''}" d="M290 225 H400 V120"/>`;
  } else if (circuit.id === 'alu') {
    const r = L.alu(v.X, v.Y, v.zx, v.nx, v.zy, v.ny, v.f, v.no);
    s += text(70, 30, `X=${v.X}`) + text(70, 150, `Y=${v.Y}`) +
      box(140, 12, 130, 70, 'zx / nx', `X'=${r.X}`) + box(140, 130, 130, 70, 'zy / ny', `Y'=${r.Y}`) +
      wire(90, 43, 140, 43, v.X) + wire(90, 163, 140, 163, v.Y) +
      wire(270, 47, 320, 85, r.X) + wire(270, 165, 320, 115, r.Y) +
      box(320, 65, 110, 70, v.f ? 'ADD' : 'AND', r.result) + wire(430, 100, 460, 100, r.result) +
      box(460, 65, 90, 70, 'no', v.no ? 'NOT' : 'PASS') + wire(550, 100, 580, 100, r.out) +
      text(560, 160, `OUT=${r.out}`) + text(560, 180, `ZR=${r.zr} NG=${r.ng}`);
  } else {
    const ins = circuit.inputs, hRows = Math.max(ins.length, out.length, 3);
    h = 40 + hRows * 30;
    s += box(235, 15, 150, h - 30, circuit.name);
    ins.forEach((f, i) => {
      const y = 30 + i * 30;
      s += text(12, y + 4, `${f.name}=${format(v[f.name], f.width)}`, 'start') +
        wire(180, y, 235, y, f.width === 1 ? v[f.name] : null);
    });
    out.forEach((o, i) => {
      const y = 30 + i * 30;
      s += wire(385, y, 420, y, o.width === 1 ? o.value : null) +
        text(425, y + 4, `${o.name}=${format(o.value, o.width)}`, 'start');
    });
  }
  svg.setAttribute('viewBox', `0 0 650 ${h}`);
  svg.setAttribute('aria-label', `Diagrama de ${circuit.name}`);
  svg.innerHTML = s;
}

function table(headers, rows) {
  return '<table><thead><tr>' + headers.map(x => `<th scope="col">${x}</th>`).join('') +
    '</tr></thead><tbody>' + rows.map(r => `<tr${r.active ? ' class="selected"' : ''}>` +
    r.cells.map(x => `<td>${x}</td>`).join('') + '</tr>').join('') + '</tbody></table>';
}

function details(v, out) {
  if (circuit.id === 'add16' || circuit.id === 'inc16') {
    $('detailsTitle').textContent = '3. Propagação do carry (bit 0 → bit 15)';
    const r = L.add16(circuit.id === 'inc16' ? v.IN : v.A, circuit.id === 'inc16' ? 1 : v.B);
    $('details').innerHTML = table(['Bit', 'A', 'B', 'Cin', 'Sum', 'Cout'], r.stages.map(s => ({
      active: s.carry === 1,
      cells: [s.i, s.a, s.b, s.cin, s.sum, s.carry],
    })));
    return;
  }
  if (circuit.id === 'alu') {
    $('detailsTitle').textContent = '3. As 18 operações especificadas';
    const code = ['zx', 'nx', 'zy', 'ny', 'f', 'no'].map(k => v[k]).join('');
    $('details').innerHTML = table(['Controles', 'Operação', 'OUT (signed)', 'Hex', 'ZR', 'NG'], L.ALU_OPS.map(([bits, name]) => {
      const r = L.alu(v.X, v.Y, ...bits.split('').map(Number));
      return { active: bits === code, cells: [bits, name, L.signed(r.out), r.out.toString(16).padStart(4, '0'), r.zr, r.ng] };
    }));
    return;
  }
  if (!circuit.run) {
    $('detailsTitle').textContent = '3. Regras de atualização';
    $('details').innerHTML = table(['Clock', 'LOAD', 'Q próximo'], [
      { cells: ['0 → 1', circuit.id !== 'dff' ? '1' : '—', circuit.id !== 'dff' ? 'IN' : 'D'] },
      ...(circuit.id !== 'dff' ? [{ cells: ['0 → 1', '0', 'Q anterior'] }] : []),
      { cells: ['Sem borda de subida', 'Qualquer', 'Q anterior'] },
    ]);
    return;
  }
  const bits = circuit.inputs.reduce((s, f) => s + f.width, 0);
  const rows = [];
  const headers = [...circuit.inputs.map(f => f.name), ...out.map(o => o.name)];
  if (bits <= 8) {
    $('detailsTitle').textContent = '3. Tabela-verdade completa';
    for (let n = 0; n < 2 ** bits; n++) {
      let x = n, vals = {};
      for (const f of [...circuit.inputs].reverse()) {
        vals[f.name] = x % (2 ** f.width);
        x = Math.floor(x / (2 ** f.width));
      }
      rows.push({
        active: circuit.inputs.every(f => v[f.name] === vals[f.name]),
        cells: [...circuit.inputs.map(f => format(vals[f.name], f.width)), ...circuit.run(vals).map(o => format(o.value, o.width))],
      });
    }
  } else if (circuit.inputs.some(f => f.name === 'SEL')) {
    $('detailsTitle').textContent = '3. Todos os seletores (entradas atuais)';
    const f = circuit.inputs.find(f => f.name === 'SEL');
    for (let s = 0; s < 2 ** f.width; s++) {
      const vals = { ...v, SEL: s };
      rows.push({
        active: s === v.SEL,
        cells: [...circuit.inputs.map(f => format(vals[f.name], f.width)), ...circuit.run(vals).map(o => format(o.value, o.width))],
      });
    }
  } else {
    $('detailsTitle').textContent = '3. Operação bit a bit';
    for (let i = 15; i >= 0; i--) {
      rows.push({ cells: [i, ...circuit.inputs.map(f => (v[f.name] >> i) & 1), ...out.map(o => (o.value >> i) & 1)] });
    }
    headers.unshift('Bit');
  }
  $('details').innerHTML = table(headers, rows);
}

function renderOutputCards(out) {
  $('outputs').innerHTML = out.map(o =>
    `<div class="result"><span>${o.name}</span><strong>${o.value === null ? 'X' : o.value}</strong>` +
    `<small class="mono">${o.width > 1 ? bin(o.value, o.width) : ''}</small>` +
    `${o.width === 16 ? `<small>Hex: 0x${o.value.toString(16).padStart(4, '0').toUpperCase()} · signed: ${L.signed(o.value)}</small>` : ''}</div>`
  ).join('');
}

function update() {
  if (getRamSize(circuit) > 0) { try { const sz = getRamSize(circuit); const a = (read().ADDRESS ?? 0) & (sz - 1); const m = state.mem || {}; state.q = (a in m) ? m[a] : null; } catch {} }
  let v;
  try {
    v = read();
    $('error').textContent = '';
  } catch (e) {
    $('error').textContent = e.message;
    $('outputs').replaceChildren();
    $('diagram').replaceChildren();
    $('details').replaceChildren();
    $('explanation').textContent = '';
    return;
  }
  const out = getOutputs(v);
  renderOutputCards(out);
  resetHdlBanner();
  $('explanation').textContent = (circuit.id === 'half' || circuit.id === 'full')
    ? `${v.A} + ${v.B}${circuit.id === 'full' ? ' + ' + v.CIN : ''} = ${out[1].value}${out[0].value} (binário) = ${v.A + v.B + (v.CIN || 0)} (decimal).`
    : !circuit.run
      ? `Q=${format(state.q, 1)}; ${state.q === null ? 'estado ainda não inicializado.' : 'estado armazenado.'}`
      : '';
  $('clkStatus').textContent = `Time: ${state.cycle || 0}${state.clk ? '+' : ''} · ${state.clk ? 'Interno (D) = ' + (state.pending ?? 'X') + ' · ' : ''}Q = ${format(state.q, 1)}`;
  if (circuit.id === 'alu') {
    const code = ['zx', 'nx', 'zy', 'ny', 'f', 'no'].map(k => v[k]).join('');
    $('op').value = L.ALU_OPS.some(([k]) => k === code) ? code : 'custom';
  }
  draw(v, out);
  details(v, out);
  renderRam8Panel();
}

async function runHdlVerification() {
  let v;
  try { v = read(); } catch (e) { $('error').textContent = e.message; return; }

  const btn = $('btnRunHdl');
  const badge = $('hdlBadge');
  const status = $('hdlStatus');
  btn.disabled = true;
  status.textContent = 'Executando simulação real em iverilog/vvp...';

  try {
    const params = new URLSearchParams(circuit.toQuery(v, state));
    const resp = await fetch(`${circuit.endpoint}?${params.toString()}`);
    const data = await resp.json();
    if (!resp.ok) throw new Error(data.detail || `HTTP ${resp.status}`);

    const simMs = resp.headers.get('X-Sim-Time-Ms') || '?';
    const expected = getOutputs(v);
    const actual = circuit.fromApi(data.outputs);
    const match = expected.length === actual.length && expected.every((e, i) => e.value === actual[i].value);

    renderOutputCards(actual);
    badge.className = `hdl-badge ${match ? 'pass' : 'fail'}`;
    badge.textContent = match ? `PASS · ${simMs} ms` : `MISMATCH · ${simMs} ms`;
    const summary = actual.map(o => `${o.name}=${o.value === null ? 'X' : o.value}`).join(', ');
    status.textContent = match
      ? `Validado no iverilog/vvp (${summary}) — saída HDL idêntica ao Modelo de Referência JS.`
      : `Divergência detectada entre RTL (${summary}) e Modelo JS!`;
  } catch (err) {
    badge.className = 'hdl-badge fail';
    badge.textContent = 'ERRO HDL';
    status.textContent = `Falha na execução FastAPI/vvp: ${err.message}`;
  } finally {
    btn.disabled = false;
  }
}

async function loadEdaStatus() {
  try {
    const resp = await fetch('/api/eda/status');
    const data = await resp.json();
    const ok = Object.entries(data.tools).filter(([, v]) => v).map(([k]) => k);
    const missing = Object.entries(data.tools).filter(([, v]) => !v).map(([k]) => k);
    $('edaStatus').textContent =
      `EDA ativo: ${ok.join(', ')} (${data.compiled_circuits} binários .vvp)` +
      (missing.length ? ` · Próximos no host: ${missing.join(', ')}` : '');
  } catch {
    $('edaStatus').textContent = 'Backend FastAPI offline ou indisponível.';
  }
}

function evalNext(prevQ, v) {
  return circuit.id === 'dff'
    ? L.dff({ clk: 0, q: prevQ }, 1, v.D)
    : circuit.id === 'pc'
      ? L.pc({ clk: 0, q: prevQ }, 1, v.IN, v.LOAD, v.INC, v.RESET)
      : getRamSize(circuit) > 0
        ? L.ramN({ clk: 0, mem: state.mem || {}, q: prevQ }, 1, v.IN, v.LOAD, v.ADDRESS, getRamSize(circuit))
      : circuit.id === 'register'
        ? L.register({ clk: 0, q: prevQ }, 1, v.IN, v.LOAD)
      : L.bit({ clk: 0, q: prevQ }, 1, v.IN, v.LOAD);
}

function tickTock() {
  const v = read();
  const cycle = state.cycle || 0;
  if (state.clk === 0) {
    // TICK (t -> t+): captura no estado interno (pending), sem mudar OUT (q) ainda
    const next = evalNext(state.q, v);
    state = {
      ...state,
      clk: 1,
      cycle,
      pending: next.q, pendingMem: next.mem || state.mem,
      lastEdge: { clk_prev: 0, clk: 0, q_prev: state.q },
    };
  } else {
    // TOCK (t+ -> t+1): publica o estado interno (pending) na saída OUT (q)
    const prevQ = state.q;
    const nextQ = state.pending !== undefined ? state.pending : prevQ;
    state = {
      clk: 0,
      q: nextQ,
      mem: state.pendingMem || state.mem,
      cycle: cycle + 1,
      pending: null,
      pendingMem: null,
      lastEdge: { clk_prev: 0, clk: 1, q_prev: prevQ },
    };
  }
}

$('btnRunHdl').addEventListener('click', runHdlVerification);
$('toggle').addEventListener('click', () => { try { tickTock(); update(); } catch (e) { $('error').textContent = e.message; } });
$('pulse').addEventListener('click', () => {
  try {
    const v = read();
    const prevQ = state.q;
    const cycle = state.cycle || 0;
    const afterRise = evalNext(prevQ, v);
    state = { clk: 0, q: afterRise.q, mem: afterRise.mem || state.mem, cycle: cycle + 1, pending: null, pendingMem: null, lastEdge: { clk_prev: 0, clk: 1, q_prev: prevQ } };
    update();
  } catch (e) { $('error').textContent = e.message; }
});
$('restart').addEventListener('click', () => {
  state = { clk: 0, q: null, cycle: 0, pending: null, mem: {}, pendingMem: null, lastEdge: { clk_prev: 0, clk: 0, q_prev: null } };
  update();
});

for (const [code, name] of L.ALU_OPS) $('op').add(new Option(`${name} — ${code}`, code));
$('op').add(new Option('Controles personalizados', 'custom'));
$('op').lastElementChild.disabled = true;
$('op').addEventListener('change', () => {
  const code = $('op').value;
  if (code.length !== 6) return;
  ['zx', 'nx', 'zy', 'ny', 'f', 'no'].forEach((k, i) => $('in-' + k).value = code[i]);
  update();
});

for (const group of [1, 2, 3]) {
  const h = document.createElement('h3');
  h.textContent = groups[group];
  $('nav').append(h);
  for (const c of Circuits.filter(c => c.group === group)) {
    const b = document.createElement('button');
    b.textContent = c.name;
    b.dataset.id = c.id;
    b.addEventListener('click', () => select(c.id));
    $('nav').append(b);
  }
}

select('full');
loadEdaStatus();


// --- Painel visual da RAM8 (endereços 0..7, igual ao Nand2Tetris) ---
function toSigned16(n) {
  if (n === null || n === undefined) return 'X';
  const u = n & 0xFFFF;
  return u >= 32768 ? u - 65536 : u;
}

function renderRam8Panel() {
  const clockBox = $('clock');
  if (!clockBox) return;
  let panel = $('ram8Panel');
  if (!panel) {
    panel = document.createElement('div');
    panel.id = 'ram8Panel';
    panel.style.cssText = 'margin-top:12px; padding:10px; border:1px solid #2b3a4a; border-radius:8px; background:#0f1722;';
    clockBox.appendChild(panel);
  }
  const ramSize = getRamSize(circuit);
  if (!ramSize) {
    panel.style.display = 'none';
    return;
  }
  panel.style.display = 'block';
  if (!state.mem || typeof state.mem !== 'object') state.mem = {};

  const maxAddr = ramSize - 1;
  const bits = Math.round(Math.log2(ramSize));
  let addr = 0;
  try { addr = (read().ADDRESS ?? 0) & maxAddr; } catch {}

  const pageSize = ramSize <= 512 ? ramSize : 128;
  const base = Math.floor(addr / pageSize) * pageSize;
  const end = Math.min(base + pageSize - 1, maxAddr);
  const indices = Array.from({ length: end - base + 1 }, (_, k) => base + k);

  const rows = indices.map(i => {
    const val = (i in state.mem) ? state.mem[i] : null;
    const active = i === addr;
    const bg = active ? 'background:#4b3f11; color:#ffe57f; font-weight:700;' : 'background:#141e2b; color:#cbd5e1;';
    const disp = val === null || val === undefined ? 'X' : `${toSigned16(val)}${val >= 32768 ? ` (${val})` : ''}`;
    return `<tr data-addr="${i}" style="${bg} cursor:pointer;">
      <td style="padding:4px 10px; border-bottom:1px solid #243242; font-family:monospace;">${i}</td>
      <td style="padding:4px 10px; border-bottom:1px solid #243242; text-align:right; font-family:monospace;">${disp}</td>
    </tr>`;
  }).join('');

  const navBtns = ramSize > pageSize ? `
    <button id="btnRamPrev" type="button" style="padding:4px 8px; font-size:12px; cursor:pointer;" ${base === 0 ? 'disabled' : ''}>◀ -${pageSize}</button>
    <button id="btnRamNext" type="button" style="padding:4px 8px; font-size:12px; cursor:pointer;" ${end >= maxAddr ? 'disabled' : ''}>+${pageSize} ▶</button>
  ` : '';

  const rangeInfo = ramSize > pageSize
    ? `Exibindo ${base}..${end} de 0..${maxAddr}`
    : `0..${maxAddr}`;

  panel.innerHTML = `
    <div style="display:flex; flex-wrap:wrap; gap:6px; justify-content:space-between; align-items:center; margin-bottom:8px;">
      <strong style="font-size:13px; color:#e2e8f0;">${circuit.name} · ${ramSize} endereços (${bits} bits) · ${rangeInfo}</strong>
      <div style="display:flex; gap:6px;">
        ${navBtns}
        <button id="btnRam8Sample" type="button" style="padding:4px 8px; font-size:12px; cursor:pointer;">Carregar exemplo do vídeo</button>
      </div>
    </div>
    <div style="max-height:280px; overflow-y:auto; border:1px solid #243242; border-radius:6px;">
      <table style="width:100%; border-collapse:collapse; font-size:13px;">
        <thead style="position:sticky; top:0; background:#0f1722; z-index:1;">
          <tr style="color:#94a3b8; text-align:left;">
            <th style="padding:6px 10px; border-bottom:1px solid #334155;">Addr</th>
            <th style="padding:6px 10px; border-bottom:1px solid #334155; text-align:right;">Valor (16-bit)</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;

  const setAddr = (a) => {
    const clamped = Math.max(0, Math.min(maxAddr, a));
    const inp = $('in-ADDRESS');
    if (inp) inp.value = String(clamped);
    const val = (clamped in state.mem) ? state.mem[clamped] : null;
    state.q = val;
    state.lastEdge = { clk_prev: 0, clk: 0, q_prev: val };
    update();
  };

  panel.querySelectorAll('tr[data-addr]').forEach(tr => {
    tr.addEventListener('click', () => setAddr(Number(tr.dataset.addr)));
  });

  const btnPrev = $('btnRamPrev');
  if (btnPrev) btnPrev.addEventListener('click', () => setAddr(base - pageSize));
  const btnNext = $('btnRamNext');
  if (btnNext) btnNext.addEventListener('click', () => setAddr(base + pageSize));

  const btnSample = $('btnRam8Sample');
  if (btnSample) {
    btnSample.addEventListener('click', () => {
      state.mem = { 0: 23, 1: (-192) & 0xFFFF, 2: 5, 3: 0, 4: 7, 5: 8373, 6: 0, 7: 6252 };
      const inpIn = $('in-IN'), inpLoad = $('in-LOAD');
      if (inpIn) inpIn.value = '0';
      if (inpLoad) inpLoad.value = '0';
      setAddr(0);
    });
  }

  const activeRow = panel.querySelector(`tr[data-addr="${addr}"]`);
  if (activeRow) activeRow.scrollIntoView({ block: 'nearest' });
}
