const MAX_SAMPLES = 10;

const BINARY_INPUTS = [
  { key: "a", label: "in: a", color: "#f8fafc" },
  { key: "b", label: "in: b", color: "#38bdf8" },
];

const SINGLE_OUTPUT = [{ key: "y", label: "out: y", color: "#22c55e" }];

const CIRCUITS = {
  not: {
    label: "NOT",
    name: "Porta NOT",
    expr: "y = ~a",
    rtlPath: "rtl/gates/not.v",
    endpoint: "/api/gates/not",
    type: "combinational",
    hasClock: false,
    inputs: [{ key: "a", label: "in: a", color: "#f8fafc" }],
    outputs: SINGLE_OUTPUT,
  },
  and: {
    label: "AND",
    name: "Porta AND",
    expr: "y = a & b",
    rtlPath: "rtl/gates/and.v",
    endpoint: "/api/gates/and",
    type: "combinational",
    hasClock: false,
    inputs: BINARY_INPUTS,
    outputs: SINGLE_OUTPUT,
  },
  or: {
    label: "OR",
    name: "Porta OR",
    expr: "y = a | b",
    rtlPath: "rtl/gates/or.v",
    endpoint: "/api/gates/or",
    type: "combinational",
    hasClock: false,
    inputs: BINARY_INPUTS,
    outputs: SINGLE_OUTPUT,
  },
  nand: {
    label: "NAND",
    name: "Porta NAND",
    expr: "y = ~(a & b)",
    rtlPath: "rtl/gates/nand.v",
    endpoint: "/api/gates/nand",
    type: "combinational",
    hasClock: false,
    inputs: BINARY_INPUTS,
    outputs: SINGLE_OUTPUT,
  },
  nor: {
    label: "NOR",
    name: "Porta NOR",
    expr: "y = ~(a | b)",
    rtlPath: "rtl/gates/nor.v",
    endpoint: "/api/gates/nor",
    type: "combinational",
    hasClock: false,
    inputs: BINARY_INPUTS,
    outputs: SINGLE_OUTPUT,
  },
  xor: {
    label: "XOR",
    name: "Porta XOR",
    expr: "y = a ^ b",
    rtlPath: "rtl/gates/xor.v",
    endpoint: "/api/gates/xor",
    type: "combinational",
    hasClock: false,
    inputs: BINARY_INPUTS,
    outputs: SINGLE_OUTPUT,
  },
  xnor: {
    label: "XNOR",
    name: "Porta XNOR",
    expr: "y = ~(a ^ b)",
    rtlPath: "rtl/gates/xnor.v",
    endpoint: "/api/gates/xnor",
    type: "combinational",
    hasClock: false,
    inputs: BINARY_INPUTS,
    outputs: SINGLE_OUTPUT,
  },
};

let activeKey = "and";
let stepCount = 1;
let stagedInputs = {};
let lastInputs = {};
let lastOutputs = {};
let history = [];
let isBusy = false;

function getCircuit() {
  return CIRCUITS[activeKey];
}

function inputsChanged() {
  const circuit = getCircuit();
  return circuit.inputs.some((s) => stagedInputs[s.key] !== lastInputs[s.key]);
}

async function selectCircuit(key) {
  if (isBusy || key === activeKey) return;
  activeKey = key;
  renderTabs();
  await resetSim();
}

async function simulateVerilog(payload) {
  const circuit = getCircuit();
  const params = new URLSearchParams(payload);
  const response = await fetch(`${circuit.endpoint}?${params.toString()}`);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.detail || `HTTP ${response.status}`);
  }
  return data.outputs;
}

function toggleInput(pin) {
  if (isBusy) return;
  stagedInputs = {
    ...stagedInputs,
    [pin]: stagedInputs[pin] === 1 ? 0 : 1,
  };
  renderControls();
}

async function stepSimulation() {
  if (isBusy) return;
  isBusy = true;

  const stepBtn = document.getElementById("btn-step");
  stepBtn.disabled = true;

  const circuit = getCircuit();
  const payload = circuit.hasClock
    ? { ...stagedInputs, ...lastOutputs }
    : { ...stagedInputs };

  try {
    const outputs = await simulateVerilog(payload);
    stepCount += 1;
    lastInputs = { ...stagedInputs };
    lastOutputs = { ...outputs };

    history.push({
      step: stepCount,
      inputs: { ...lastInputs },
      outputs: { ...lastOutputs },
    });
    if (history.length > MAX_SAMPLES) history.shift();

    render();
  } catch (err) {
    showError(err.message);
  } finally {
    isBusy = false;
    stepBtn.disabled = false;
  }
}

async function resetSim() {
  if (isBusy) return;
  isBusy = true;

  const circuit = getCircuit();
  const zeroInputs = {};
  circuit.inputs.forEach((s) => (zeroInputs[s.key] = 0));

  try {
    const outputs = await simulateVerilog(zeroInputs);
    stepCount = 1;
    stagedInputs = { ...zeroInputs };
    lastInputs = { ...zeroInputs };
    lastOutputs = { ...outputs };
    history = [
      {
        step: stepCount,
        inputs: { ...lastInputs },
        outputs: { ...lastOutputs },
      },
    ];
    render();
  } catch (err) {
    showError(err.message);
  } finally {
    isBusy = false;
  }
}

function showError(msg) {
  const outEl = document.getElementById("output");
  outEl.textContent = `Erro: ${msg}`;
  outEl.classList.remove("high");
  outEl.classList.add("error");
}

function renderTabs() {
  const nav = document.getElementById("gate-tabs");
  nav.innerHTML = Object.entries(CIRCUITS)
    .map(
      ([key, c]) =>
        `<button class="gate-tab ${key === activeKey ? "active" : ""}" onclick="selectCircuit('${key}')">${c.label}</button>`
    )
    .join("");
}

function renderControls() {
  const circuit = getCircuit();

  document.getElementById("circuit-subtitle").innerHTML =
    `${circuit.name} (<code>${circuit.rtlPath}</code> &mdash; <code>${circuit.expr}</code>) executada em <code>iverilog/vvp</code> + <code>FastAPI</code>`;

  const badge = document.getElementById("type-badge");
  badge.textContent = circuit.hasClock
    ? "Sequencial (com clock)"
    : "Combinacional (sem clock)";
  badge.className = `type-badge ${circuit.type}`;

  const inputBox = document.getElementById("input-buttons");
  inputBox.innerHTML = circuit.inputs
    .map((sig) => {
      const val = stagedInputs[sig.key] ?? 0;
      return `<button class="ctrl toggle-btn ${val === 1 ? "high" : ""}" onclick="toggleInput('${sig.key}')">${sig.key} = ${val}</button>`;
    })
    .join("");

  const stepBtn = document.getElementById("btn-step");
  stepBtn.innerHTML = circuit.hasClock
    ? "&#9654; Pulso de Clock"
    : "&#9654; Simular Passo";
  stepBtn.classList.toggle("clock-mode", circuit.hasClock);

  const stepLabel = circuit.hasClock ? `t=${stepCount}` : `V${stepCount}`;
  document.getElementById("step-label").textContent = circuit.hasClock
    ? "Ciclo:"
    : "Passo:";
  document.getElementById("step-num").textContent = stepLabel;

  const simInText = circuit.inputs.map((s) => `${s.key}=${lastInputs[s.key]}`).join(", ");
  const simOutText = circuit.outputs.map((s) => `${s.key}=${lastOutputs[s.key]}`).join(", ");
  const anyHigh = circuit.outputs.some((s) => lastOutputs[s.key] === 1);

  const outEl = document.getElementById("output");
  outEl.textContent = `${stepLabel} — Entradas: ${simInText}  →  Resposta: ${simOutText}`;
  outEl.classList.remove("error");
  outEl.classList.toggle("high", anyHigh);

  const stagedText = circuit.inputs.map((s) => `${s.key}=${stagedInputs[s.key]}`).join(", ");
  const pending = inputsChanged();
  const statusEl = document.getElementById("status-bar");
  statusEl.classList.toggle("pending", pending);

  const nextLabel = circuit.hasClock ? `t=${stepCount + 1}` : `V${stepCount + 1}`;
  if (pending) {
    statusEl.innerHTML =
      `<strong>Entradas alteradas (${stagedText}):</strong> clique em <strong>Simular Passo</strong> para ler no Verilog e registar <code>${nextLabel}</code>.`;
  } else {
    statusEl.innerHTML =
      `<strong>Entradas mantidas (${stagedText}):</strong> clicar em <strong>Simular Passo</strong> repetirá os mesmos níveis no gráfico em <code>${nextLabel}</code>.`;
  }
}

function buildWavePath(points, yLow, yHigh, xStart, stepW) {
  if (points.length === 0) return "";
  let d = "";

  points.forEach((val, i) => {
    const x1 = xStart + i * stepW;
    const x2 = x1 + stepW;
    const y = val === 1 ? yHigh : yLow;

    if (i === 0) {
      d += `M ${x1} ${y} L ${x2} ${y}`;
    } else {
      const prevY = points[i - 1] === 1 ? yHigh : yLow;
      if (prevY !== y) d += ` L ${x1} ${y}`;
      d += ` L ${x2} ${y}`;
    }
  });

  return d;
}

function buildClockPath(count, yLow, yHigh, xStart, stepW) {
  let d = "";
  for (let i = 0; i < count; i++) {
    const x1 = xStart + i * stepW;
    const xm = x1 + stepW / 2;
    const x2 = x1 + stepW;
    d += i === 0
      ? `M ${x1} ${yHigh} L ${xm} ${yHigh} L ${xm} ${yLow} L ${x2} ${yLow}`
      : ` L ${x1} ${yHigh} L ${xm} ${yHigh} L ${xm} ${yLow} L ${x2} ${yLow}`;
  }
  return d;
}

function buildTrackGuides(yLow, yHigh, xStart, endX) {
  return `
    <line x1="${xStart}" y1="${yHigh}" x2="${endX}" y2="${yHigh}" stroke="#172033" stroke-width="1" />
    <line x1="${xStart}" y1="${yLow}" x2="${endX}" y2="${yLow}" stroke="#172033" stroke-width="1" />
    <text x="${xStart - 10}" y="${yHigh + 4}" fill="#64748b" font-size="10" font-family="monospace" text-anchor="end">1</text>
    <text x="${xStart - 10}" y="${yLow + 4}" fill="#64748b" font-size="10" font-family="monospace" text-anchor="end">0</text>
  `;
}

function buildBitLabels(values, yLow, yHigh, xStart, stepW, color) {
  return values
    .map((val, i) => {
      const cx = xStart + i * stepW + stepW / 2;
      const y = val === 1 ? yHigh + 16 : yLow - 6;
      const fill = val === 1 ? color : "#64748b";
      return `<text x="${cx}" y="${y}" fill="${fill}" font-size="11" font-family="monospace" font-weight="700" text-anchor="middle">${val}</text>`;
    })
    .join("");
}

function renderWaveforms() {
  const circuit = getCircuit();
  const svg = document.getElementById("wave-svg");

  const xStart = 125;
  const stepW = 64;
  const endX = xStart + MAX_SAMPLES * stepW;
  const rowH = 54;
  const waveAmp = 26;
  const topPad = 38;

  const extraClkRow = circuit.hasClock ? 1 : 0;
  const totalRows = extraClkRow + circuit.inputs.length + circuit.outputs.length;
  const svgHeight = topPad + totalRows * rowH + 26;
  svg.setAttribute("viewBox", `0 0 800 ${svgHeight}`);

  let grid = "";
  history.forEach((row, i) => {
    const x = xStart + i * stepW;
    const isCurrent = i === history.length - 1;
    const colLabel = circuit.hasClock ? `t=${row.step}` : `V${row.step}`;
    const labelColor = isCurrent ? (circuit.hasClock ? "#fbbf24" : "#38bdf8") : "#94a3b8";

    grid += `<line x1="${x}" y1="16" x2="${x}" y2="${svgHeight - 14}" stroke="#1e293b" stroke-width="1.5" stroke-dasharray="4,4" />`;
    grid += `<text x="${x + stepW / 2}" y="24" fill="${labelColor}" font-size="12" font-family="monospace" text-anchor="middle">${colLabel}</text>`;
  });

  let tracks = "";
  let rowIndex = 0;

  if (circuit.hasClock) {
    const yHigh = topPad + rowIndex * rowH + 8;
    const yLow = yHigh + waveAmp;
    const clkPath = buildClockPath(history.length, yLow, yHigh, xStart, stepW);
    tracks += buildTrackGuides(yLow, yHigh, xStart, endX);
    tracks += `
      <text x="18" y="${yHigh + waveAmp / 2 + 4}" fill="#f59e0b" font-size="13" font-family="monospace" font-weight="700">CLK</text>
      <path d="${clkPath}" fill="none" stroke="#f59e0b" stroke-width="2.5" />
    `;
    rowIndex += 1;
  }

  circuit.inputs.forEach((sig) => {
    const yHigh = topPad + rowIndex * rowH + 8;
    const yLow = yHigh + waveAmp;
    const values = history.map((r) => r.inputs[sig.key]);
    const path = buildWavePath(values, yLow, yHigh, xStart, stepW);
    const bitLabels = buildBitLabels(values, yLow, yHigh, xStart, stepW, sig.color);

    tracks += buildTrackGuides(yLow, yHigh, xStart, endX);
    tracks += `
      <text x="18" y="${yHigh + waveAmp / 2 + 4}" fill="${sig.color}" font-size="13" font-family="monospace" font-weight="700">${sig.label}</text>
      <path d="${path}" fill="none" stroke="${sig.color}" stroke-width="3" />
      ${bitLabels}
    `;
    rowIndex += 1;
  });

  const dividerY = topPad + rowIndex * rowH - 3;
  tracks += `<line x1="16" y1="${dividerY}" x2="${endX}" y2="${dividerY}" stroke="#334155" stroke-width="1" stroke-dasharray="3,4" />`;

  circuit.outputs.forEach((sig) => {
    const yHigh = topPad + rowIndex * rowH + 12;
    const yLow = yHigh + waveAmp;
    const values = history.map((r) => r.outputs[sig.key]);
    const path = buildWavePath(values, yLow, yHigh, xStart, stepW);
    const bitLabels = buildBitLabels(values, yLow, yHigh, xStart, stepW, sig.color);

    tracks += buildTrackGuides(yLow, yHigh, xStart, endX);
    tracks += `
      <text x="18" y="${yHigh + waveAmp / 2 + 4}" fill="${sig.color}" font-size="13" font-family="monospace" font-weight="700">${sig.label}</text>
      <path d="${path}" fill="none" stroke="${sig.color}" stroke-width="3.5" />
      ${bitLabels}
    `;
    rowIndex += 1;
  });

  svg.innerHTML = grid + tracks;
}

function render() {
  renderTabs();
  renderControls();
  renderWaveforms();
}


CIRCUITS.mux = {
  label: "MUX",
  name: "Multiplexador 2:1",
  expr: "y = sel ? b : a",
  rtlPath: "rtl/routing/mux.v",
  endpoint: "/api/routing/mux",
  type: "combinational",
  hasClock: false,
  inputs: [
    { key: "a", label: "in: a", color: "#f8fafc" },
    { key: "b", label: "in: b", color: "#38bdf8" },
    { key: "sel", label: "in: sel", color: "#c084fc" },
  ],
  outputs: [{ key: "y", label: "out: y", color: "#22c55e" }],
};

CIRCUITS.dmux = {
  label: "DMUX",
  name: "Demultiplexador 1:2",
  expr: "a = ~sel & in, b = sel & in",
  rtlPath: "rtl/routing/dmux.v",
  endpoint: "/api/routing/dmux",
  type: "combinational",
  hasClock: false,
  inputs: [
    { key: "in", label: "in: in", color: "#f8fafc" },
    { key: "sel", label: "in: sel", color: "#c084fc" },
  ],
  outputs: [
    { key: "a", label: "out: a", color: "#22c55e" },
    { key: "b", label: "out: b", color: "#a3e635" },
  ],
};

renderTabs();
resetSim();
