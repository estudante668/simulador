const MAX_SAMPLES = 10;

const CIRCUITS = {
  and: {
    name: "Porta Lógica AND",
    rtlPath: "rtl/gates/and.v",
    endpoint: "/api/gates/and",
    type: "combinational",
    hasClock: false,
    inputs: [
      { key: "a", label: "in: a", color: "#f8fafc" },
      { key: "b", label: "in: b", color: "#38bdf8" },
    ],
    outputs: [
      { key: "y", label: "out: y", color: "#22c55e" },
    ],
  },
};

let activeKey = "and";
let stepCount = 1;

// Entradas preparadas nos botões (aguardando o clique em "Simular Passo")
let stagedInputs = { a: 0, b: 0 };

// Último estado efetivamente simulado no Verilog
let lastInputs = { a: 0, b: 0 };
let lastOutputs = { y: 0 };

let history = [];
let isBusy = false;

function getCircuit() {
  return CIRCUITS[activeKey];
}

function inputsChanged() {
  const circuit = getCircuit();
  return circuit.inputs.some((s) => stagedInputs[s.key] !== lastInputs[s.key]);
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

// 1. Apenas prepara os bits de entrada (não roda Verilog nem avança o gráfico)
function toggleInput(pin) {
  if (isBusy) return;
  stagedInputs = {
    ...stagedInputs,
    [pin]: stagedInputs[pin] === 1 ? 0 : 1,
  };
  renderControls();
}

// 2. Dispara a leitura das entradas, executa no Verilog e avança 1 passo no gráfico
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

function renderControls() {
  const circuit = getCircuit();

  // Selo e texto do botão de disparo (pronto para alternar quando houver clock)
  const badge = document.getElementById("type-badge");
  badge.textContent = circuit.hasClock
    ? "Sequencial (com clock)"
    : "Combinacional (sem clock)";
  badge.className = `type-badge ${circuit.type}`;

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

  // Botões mostram os bits preparados (stagedInputs)
  circuit.inputs.forEach((sig) => {
    const btn = document.getElementById(`btn-${sig.key}`);
    if (!btn) return;
    const val = stagedInputs[sig.key];
    btn.textContent = `${sig.key} = ${val}`;
    btn.classList.toggle("high", val === 1);
  });

  // Caixa de resultado mostra o último passo simulado no Verilog
  const simInText = circuit.inputs.map((s) => `${s.key}=${lastInputs[s.key]}`).join(", ");
  const simOutText = circuit.outputs.map((s) => `${s.key}=${lastOutputs[s.key]}`).join(", ");
  const anyHigh = circuit.outputs.some((s) => lastOutputs[s.key] === 1);

  const outEl = document.getElementById("output");
  outEl.textContent = `${stepLabel} — Entradas: ${simInText}  →  Resposta: ${simOutText}`;
  outEl.classList.remove("error");
  outEl.classList.toggle("high", anyHigh);

  // Barra de status indica se as entradas foram alteradas antes do próximo clique
  const stagedText = circuit.inputs.map((s) => `${s.key}=${stagedInputs[s.key]}`).join(", ");
  const pending = inputsChanged();
  const statusEl = document.getElementById("status-bar");
  statusEl.classList.toggle("pending", pending);

  const nextLabel = circuit.hasClock ? `t=${stepCount + 1}` : `V${stepCount + 1}`;
  if (pending) {
    statusEl.innerHTML =
      `<strong>Entradas alteradas (${stagedText}):</strong> clique em <strong>Simular Passo</strong> para ler no Verilog e registrar <code>${nextLabel}</code>.`;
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

function renderWaveforms() {
  const circuit = getCircuit();
  const svg = document.getElementById("wave-svg");

  const xStart = 110;
  const stepW = 66;
  const rowH = 48;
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
    const yHigh = topPad + rowIndex * rowH + 6;
    const yLow = yHigh + waveAmp;
    const clkPath = buildClockPath(history.length, yLow, yHigh, xStart, stepW);
    tracks += `
      <text x="20" y="${yLow - 6}" fill="#f59e0b" font-size="13" font-family="monospace" font-weight="700">CLK</text>
      <path d="${clkPath}" fill="none" stroke="#f59e0b" stroke-width="2.5" />
    `;
    rowIndex += 1;
  }

  circuit.inputs.forEach((sig) => {
    const yHigh = topPad + rowIndex * rowH + 6;
    const yLow = yHigh + waveAmp;
    const values = history.map((r) => r.inputs[sig.key]);
    const path = buildWavePath(values, yLow, yHigh, xStart, stepW);

    tracks += `
      <text x="20" y="${yLow - 6}" fill="${sig.color}" font-size="13" font-family="monospace" font-weight="700">${sig.label}</text>
      <path d="${path}" fill="none" stroke="${sig.color}" stroke-width="3" />
    `;
    rowIndex += 1;
  });

  const dividerY = topPad + rowIndex * rowH - 4;
  tracks += `<line x1="16" y1="${dividerY}" x2="784" y2="${dividerY}" stroke="#334155" stroke-width="1" stroke-dasharray="3,4" />`;

  circuit.outputs.forEach((sig) => {
    const yHigh = topPad + rowIndex * rowH + 10;
    const yLow = yHigh + waveAmp;
    const values = history.map((r) => r.outputs[sig.key]);
    const path = buildWavePath(values, yLow, yHigh, xStart, stepW);

    tracks += `
      <text x="20" y="${yLow - 6}" fill="${sig.color}" font-size="13" font-family="monospace" font-weight="700">${sig.label}</text>
      <path d="${path}" fill="none" stroke="${sig.color}" stroke-width="3.5" />
    `;
    rowIndex += 1;
  });

  svg.innerHTML = grid + tracks;
}

function render() {
  renderControls();
  renderWaveforms();
}

resetSim();
