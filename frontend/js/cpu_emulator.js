(function () {
  const PRESETS = {
    sum100: {
      ram: {},
      code: `// Soma 1 + 2 + ... + 100 e grava em RAM[16] (sum = 5050)
@i
M=1
@sum
M=0
(LOOP)
  @i
  D=M
  @100
  D=D-A
  @END
  D;JGT
  @i
  D=M
  @sum
  M=D+M
  @i
  M=M+1
  @LOOP
  0;JMP
(END)
  @END
  0;JMP`
    },
    mult: {
      ram: { 0: 6, 1: 7, 2: 0 },
      code: `// Mult.asm: R2 = R0 * R1 (edite R0 e R1 na tabela RAM)
@R2
M=0
@R0
D=M
@n
M=D
(LOOP)
  @n
  D=M
  @END
  D;JLE
  @R1
  D=M
  @R2
  M=D+M
  @n
  M=M-1
  @LOOP
  0;JMP
(END)
  @END
  0;JMP`
    },
    fill: {
      ram: {},
      code: `// Fill.asm: segura qualquer tecla (com Teclado ativo) para escurecer a tela
(LOOP)
  @KBD
  D=M
  @WHITE
  D;JEQ
  @color
  M=-1
  @DRAW_INIT
  0;JMP
(WHITE)
  @color
  M=0
(DRAW_INIT)
  @SCREEN
  D=A
  @addr
  M=D
(DRAW)
  @addr
  D=M
  @24576
  D=D-A
  @LOOP
  D;JGE
  @color
  D=M
  @addr
  A=M
  M=D
  @addr
  M=M+1
  @DRAW
  0;JMP`
    }
  };

  const SPECIAL_KEYS = {
    Enter: 128, Backspace: 129, ArrowLeft: 130, ArrowUp: 131,
    ArrowRight: 132, ArrowDown: 133, Home: 134, End: 135,
    PageUp: 136, PageDown: 137, Insert: 138, Delete: 139, Escape: 140
  };

  // Estado da máquina Hack
  const ram = new Int16Array(24577); // 0..16383 RAM16K, 16384..24575 SCREEN, 24576 KBD
  let rom = []; // [{ rom_addr, source, binary }]
  let pc = 0, regA = 0, regD = 0, aluOut = 0, cycles = 0;
  let running = false, rafId = null, kbdEnabled = false, ramOffset = 0;

  function findSidebar() {
    const all = Array.from(document.querySelectorAll("aside, nav, #sidebar, .sidebar"));
    if (all.length) return all[0];
    const btn = document.getElementById("btnOpenAssembler");
    return btn ? btn.parentElement : document.body;
  }

  function findMain() {
    return document.querySelector("main, #main, .main, .content") || document.body;
  }

  function toSigned16(v) {
    v = v & 0xFFFF;
    return v >= 0x8000 ? v - 0x10000 : v;
  }

  function stepCpu() {
    if (pc < 0 || pc >= rom.length) {
      running = false;
      return false;
    }
    const bits = rom[pc].binary;
    const inst = parseInt(bits, 2);

    if ((inst & 0x8000) === 0) {
      // Instrução A
      regA = inst & 0x7FFF;
      aluOut = regA;
      pc += 1;
    } else {
      // Instrução C: 111 a c1c2c3c4c5c6 d1d2d3 j1j2j3
      const aBit = (inst >> 12) & 1;
      const cBits = (inst >> 6) & 0x3F;
      const dBits = (inst >> 3) & 0x7;
      const jBits = inst & 0x7;

      const x = regD;
      const y = aBit ? (regA >= 0 && regA < ram.length ? ram[regA] : 0) : regA;

      let out = 0;
      switch (cBits) {
        case 0b101010: out = 0; break;
        case 0b111111: out = 1; break;
        case 0b111010: out = -1; break;
        case 0b001100: out = x; break;
        case 0b110000: out = y; break;
        case 0b001101: out = ~x; break;
        case 0b110001: out = ~y; break;
        case 0b001111: out = -x; break;
        case 0b110011: out = -y; break;
        case 0b011111: out = x + 1; break;
        case 0b110111: out = y + 1; break;
        case 0b001110: out = x - 1; break;
        case 0b110010: out = y - 1; break;
        case 0b000010: out = x + y; break;
        case 0b010011: out = x - y; break;
        case 0b000111: out = y - x; break;
        case 0b000000: out = x & y; break;
        case 0b010101: out = x | y; break;
        default: out = 0;
      }
      out = toSigned16(out);
      aluOut = out;

      // Destinos (ordem segura: ler endereço A antes de sobrescrever A)
      const targetAddr = regA;
      if (dBits & 1) {
        if (targetAddr >= 0 && targetAddr < 24576) ram[targetAddr] = out;
      }
      if (dBits & 2) regD = out;
      if (dBits & 4) regA = out;

      // Saltos
      const jump =
        ((jBits & 4) && out < 0) ||
        ((jBits & 2) && out === 0) ||
        ((jBits & 1) && out > 0);

      pc = jump ? (regA & 0x7FFF) : (pc + 1);
    }
    cycles += 1;
    return true;
  }

  function renderScreen(canvas) {
    const ctx = canvas.getContext("2d");
    const img = ctx.createImageData(512, 256);
    const data = img.data;
    for (let w = 0; w < 8192; w++) {
      const word = ram[16384 + w];
      const basePixel = w * 16;
      for (let b = 0; b < 16; b++) {
        const on = (word >> b) & 1;
        const c = on ? 15 : 248;
        const idx = (basePixel + b) * 4;
        data[idx] = c;
        data[idx + 1] = c;
        data[idx + 2] = c;
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  function initCpuEmulatorUI() {
    if (document.getElementById("btnOpenCpuEmulator")) return;
    const sidebar = findSidebar();
    const main = findMain();

    const navBtn = document.createElement("button");
    navBtn.id = "btnOpenCpuEmulator";
    navBtn.type = "button";
    navBtn.textContent = "CPU Emulator (Hack)";
    navBtn.style.cssText = "width:100%; margin-top:6px; text-align:left; padding:8px 12px; border-radius:6px; border:1px solid #334155; background:#162233; color:#e2e8f0; cursor:pointer; font-size:13px;";
    sidebar.appendChild(navBtn);

    const panel = document.createElement("section");
    panel.id = "hackCpuPanel";
    panel.style.cssText = "display:none; padding:20px; color:#e2e8f0; max-width:1180px;";
    panel.innerHTML = `
      <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:10px; margin-bottom:12px;">
        <div>
          <h2 style="margin:0; font-size:20px;">CPU Emulator (Hack)</h2>
          <p style="margin:4px 0 0; font-size:13px; color:#94a3b8;">Executa programas .asm na arquitetura Hack completa (ROM, RAM16K, PC, A, D, ALU, Screen 512×256 e Keyboard).</p>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
          <select id="cpuPresetSelect" style="padding:6px 10px; border-radius:6px; background:#0f1722; color:#e2e8f0; border:1px solid #334155;">
            <option value="sum100">SumTo100.asm (Fig. 4.8)</option>
            <option value="mult">Mult.asm (R2 = R0 * R1)</option>
            <option value="fill">Fill.asm (Tela + Teclado)</option>
          </select>
          <button id="cpuLoadBtn" type="button" style="padding:7px 12px; border-radius:6px; border:none; background:#2563eb; color:#fff; font-weight:600; cursor:pointer;">Montar e Carregar</button>
          <button id="cpuStepBtn" type="button" style="padding:7px 12px; border-radius:6px; border:1px solid #334155; background:#1e293b; color:#e2e8f0; cursor:pointer;">Step</button>
          <button id="cpuRunBtn" type="button" style="padding:7px 12px; border-radius:6px; border:none; background:#16a34a; color:#fff; font-weight:600; cursor:pointer;">Run</button>
          <button id="cpuStopBtn" type="button" style="padding:7px 12px; border-radius:6px; border:1px solid #334155; background:#7f1d1d; color:#fecaca; cursor:pointer;">Stop</button>
          <button id="cpuResetBtn" type="button" style="padding:7px 12px; border-radius:6px; border:1px solid #334155; background:#1e293b; color:#e2e8f0; cursor:pointer;">Reset</button>
        </div>
      </div>

      <div style="display:flex; flex-wrap:wrap; gap:14px; align-items:center; margin-bottom:12px; font-size:12px; color:#94a3b8;">
        <label>Velocidade (ciclos/frame):
          <input id="cpuSpeed" type="range" min="1" max="5000" value="500" style="vertical-align:middle;">
          <span id="cpuSpeedVal" style="color:#e2e8f0; font-family:monospace;">500</span>
        </label>
        <span>Ciclos: <strong id="cpuCycles" style="color:#38bdf8; font-family:monospace;">0</strong></span>
        <span id="cpuStatus" style="color:#4ade80;"></span>
      </div>

      <details style="margin-bottom:12px; border:1px solid #243242; border-radius:8px; padding:8px 12px; background:#0f1722;" open>
        <summary style="cursor:pointer; font-size:13px; font-weight:600; color:#cbd5e1;">Código Fonte (.asm)</summary>
        <textarea id="cpuCodeInput" rows="8" spellcheck="false" style="width:100%; margin-top:8px; box-sizing:border-box; padding:10px; border-radius:6px; border:1px solid #334155; background:#0b121c; color:#e2e8f0; font-family:monospace; font-size:13px;"></textarea>
      </details>

      <div style="display:grid; grid-template-columns: 230px 230px 1fr; gap:12px; align-items:start;">
        <!-- ROM -->
        <div style="border:1px solid #243242; border-radius:8px; background:#0f1722; overflow:hidden;">
          <div style="padding:8px 10px; background:#141e2b; font-size:12px; font-weight:700; color:#cbd5e1; display:flex; justify-content:space-between;">
            <span>ROM (Instruções)</span>
            <span style="color:#fbbf24; font-family:monospace;">PC=<span id="cpuPcVal">0</span></span>
          </div>
          <div id="cpuRomList" style="max-height:360px; overflow-y:auto; font-family:monospace; font-size:12px;"></div>
        </div>

        <!-- RAM -->
        <div style="border:1px solid #243242; border-radius:8px; background:#0f1722; overflow:hidden;">
          <div style="padding:8px 10px; background:#141e2b; font-size:12px; font-weight:700; color:#cbd5e1; display:flex; justify-content:space-between; align-items:center;">
            <span>RAM (Dados)</span>
            <span style="color:#38bdf8; font-family:monospace;">A=<span id="cpuAVal">0</span></span>
          </div>
          <div style="padding:6px; display:flex; gap:4px; border-bottom:1px solid #1e293b;">
            <input id="cpuRamJump" type="number" min="0" max="24576" value="0" style="width:80px; padding:3px 6px; border-radius:4px; border:1px solid #334155; background:#0b121c; color:#e2e8f0; font-size:12px;">
            <button id="cpuRamJumpBtn" type="button" style="padding:3px 8px; border-radius:4px; border:1px solid #334155; background:#1e293b; color:#e2e8f0; font-size:11px; cursor:pointer;">Ir</button>
          </div>
          <div id="cpuRamList" style="max-height:324px; overflow-y:auto; font-family:monospace; font-size:12px;"></div>
        </div>

        <!-- Screen + Keyboard + Registradores/ALU -->
        <div style="display:flex; flex-direction:column; gap:12px;">
          <div style="border:1px solid #243242; border-radius:8px; padding:10px; background:#0f1722;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
              <strong style="font-size:13px; color:#cbd5e1;">Screen (512 × 256 · RAM[16384..24575])</strong>
              <button id="cpuKbdBtn" type="button" style="padding:5px 10px; border-radius:6px; border:1px solid #334155; background:#1e293b; color:#e2e8f0; font-size:12px; cursor:pointer;">Teclado: OFF (KBD=0)</button>
            </div>
            <canvas id="cpuScreenCanvas" width="512" height="256" style="width:100%; max-width:512px; height:auto; display:block; background:#f8fafc; border:1px solid #334155; image-rendering:pixelated;"></canvas>
          </div>

          <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:10px;">
            <div style="border:1px solid #243242; border-radius:8px; padding:10px; background:#0f1722; font-family:monospace;">
              <div style="font-size:11px; color:#94a3b8;">Registrador D</div>
              <div id="cpuDVal" style="font-size:18px; color:#4ade80; font-weight:700; margin-top:4px;">0</div>
            </div>
            <div style="border:1px solid #243242; border-radius:8px; padding:10px; background:#0f1722; font-family:monospace;">
              <div style="font-size:11px; color:#94a3b8;">M = RAM[A]</div>
              <div id="cpuMVal" style="font-size:18px; color:#c084fc; font-weight:700; margin-top:4px;">0</div>
            </div>
            <div style="border:1px solid #243242; border-radius:8px; padding:10px; background:#0f1722; font-family:monospace;">
              <div style="font-size:11px; color:#94a3b8;">ALU Out</div>
              <div id="cpuAluVal" style="font-size:18px; color:#fbbf24; font-weight:700; margin-top:4px;">0</div>
            </div>
          </div>
        </div>
      </div>
    `;
    main.appendChild(panel);

    const codeEl = document.getElementById("cpuCodeInput");
    const presetEl = document.getElementById("cpuPresetSelect");
    const speedEl = document.getElementById("cpuSpeed");
    const speedValEl = document.getElementById("cpuSpeedVal");
    const canvas = document.getElementById("cpuScreenCanvas");
    const kbdBtn = document.getElementById("cpuKbdBtn");
    const statusEl = document.getElementById("cpuStatus");

    function updateUI() {
      document.getElementById("cpuPcVal").textContent = pc;
      document.getElementById("cpuAVal").textContent = regA;
      document.getElementById("cpuDVal").textContent = regD;
      document.getElementById("cpuMVal").textContent = (regA >= 0 && regA < ram.length) ? ram[regA] : "—";
      document.getElementById("cpuAluVal").textContent = aluOut;
      document.getElementById("cpuCycles").textContent = cycles;

      const romList = document.getElementById("cpuRomList");
      romList.innerHTML = rom.map((ins, i) => `
        <div style="padding:3px 8px; border-top:1px solid #1e293b; background:${i === pc ? '#1d4ed8' : 'transparent'}; color:${i === pc ? '#fff' : '#cbd5e1'}; display:flex; justify-content:space-between;">
          <span style="color:${i === pc ? '#bfdbfe' : '#64748b'};">${i}</span>
          <span>${ins.source}</span>
        </div>
      `).join("");

      const ramList = document.getElementById("cpuRamList");
      const rows = [];
      const end = Math.min(ram.length, ramOffset + 32);
      for (let addr = ramOffset; addr < end; addr++) {
        const hl = addr === regA ? "background:#1e293b;" : "";
        rows.push(`
          <div style="padding:2px 8px; border-top:1px solid #1e293b; display:flex; justify-content:space-between; align-items:center; ${hl}">
            <span style="color:#64748b;">${addr}</span>
            <input data-ram-addr="${addr}" type="number" value="${ram[addr]}" style="width:90px; text-align:right; background:#0b121c; color:#e2e8f0; border:1px solid #334155; border-radius:4px; padding:1px 4px; font-family:monospace; font-size:12px;">
          </div>
        `);
      }
      ramList.innerHTML = rows.join("");
      renderScreen(canvas);
    }

    document.getElementById("cpuRamList").addEventListener("change", (e) => {
      const addr = parseInt(e.target.getAttribute("data-ram-addr"), 10);
      if (!isNaN(addr)) {
        ram[addr] = toSigned16(parseInt(e.target.value, 10) || 0);
        updateUI();
      }
    });

    async function loadProgram(applyPresetRam) {
      running = false;
      if (rafId) cancelAnimationFrame(rafId);
      statusEl.textContent = "Montando...";
      const resp = await fetch("/api/assembler/assemble", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: codeEl.value })
      });
      const data = await resp.json();
      if (data.errors && data.errors.length) {
        statusEl.style.color = "#f87171";
        statusEl.textContent = `Erro na linha ${data.errors[0].line_no}: ${data.errors[0].message}`;
        return;
      }
      rom = data.instructions || [];
      pc = 0; regA = 0; regD = 0; aluOut = 0; cycles = 0;
      ram.fill(0);
      if (applyPresetRam) {
        const p = PRESETS[presetEl.value];
        if (p && p.ram) {
          Object.entries(p.ram).forEach(([k, v]) => { ram[parseInt(k, 10)] = v; });
        }
      }
      statusEl.style.color = "#4ade80";
      statusEl.textContent = `Carregado (${rom.length} instruções).`;
      updateUI();
    }

    function runLoop() {
      if (!running) return;
      const steps = parseInt(speedEl.value, 10) || 100;
      for (let i = 0; i < steps; i++) {
        if (!stepCpu()) break;
      }
      updateUI();
      if (running) rafId = requestAnimationFrame(runLoop);
    }

    function updateKbdBtn() {
      kbdBtn.textContent = `Teclado: ${kbdEnabled ? "ON" : "OFF"} (KBD=${ram[24576]})`;
      kbdBtn.style.background = kbdEnabled ? "#2563eb" : "#1e293b";
    }

    window.addEventListener("keydown", (e) => {
      if (!kbdEnabled || panel.style.display === "none") return;
      const code = SPECIAL_KEYS[e.key] || (e.key.length === 1 ? e.key.charCodeAt(0) : 0);
      if (code) {
        ram[24576] = code;
        updateKbdBtn();
      }
    });

    window.addEventListener("keyup", () => {
      if (!kbdEnabled) return;
      ram[24576] = 0;
      updateKbdBtn();
    });

    function showCpuPanel() {
      Array.from(main.children).forEach(el => {
        if (el !== panel) el.style.display = "none";
      });
      panel.style.display = "block";
      navBtn.style.background = "#1d4ed8";
      const asmBtn = document.getElementById("btnOpenAssembler");
      if (asmBtn) asmBtn.style.background = "#162233";
      if (!rom.length) {
        codeEl.value = PRESETS[presetEl.value].code;
        loadProgram(true);
      } else {
        updateUI();
      }
    }

    function hideCpuPanel() {
      running = false;
      if (rafId) cancelAnimationFrame(rafId);
      panel.style.display = "none";
      navBtn.style.background = "#162233";
    }

    navBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      showCpuPanel();
    });

    sidebar.addEventListener("click", (e) => {
      const btn = e.target.closest("button");
      if (btn && btn !== navBtn) hideCpuPanel();
    });

    presetEl.addEventListener("change", () => {
      codeEl.value = PRESETS[presetEl.value].code;
      loadProgram(true);
    });

    document.getElementById("cpuLoadBtn").addEventListener("click", () => loadProgram(false));
    document.getElementById("cpuStepBtn").addEventListener("click", () => {
      running = false;
      stepCpu();
      updateUI();
    });
    document.getElementById("cpuRunBtn").addEventListener("click", () => {
      if (!running) {
        running = true;
        runLoop();
      }
    });
    document.getElementById("cpuStopBtn").addEventListener("click", () => { running = false; });
    document.getElementById("cpuResetBtn").addEventListener("click", () => {
      running = false;
      pc = 0; regA = 0; regD = 0; aluOut = 0; cycles = 0;
      updateUI();
    });
    document.getElementById("cpuRamJumpBtn").addEventListener("click", () => {
      const v = parseInt(document.getElementById("cpuRamJump").value, 10) || 0;
      ramOffset = Math.max(0, Math.min(24545, v));
      updateUI();
    });
    kbdBtn.addEventListener("click", () => {
      kbdEnabled = !kbdEnabled;
      if (!kbdEnabled) ram[24576] = 0;
      updateKbdBtn();
    });
    speedEl.addEventListener("input", () => { speedValEl.textContent = speedEl.value; });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initCpuEmulatorUI);
  } else {
    initCpuEmulatorUI();
  }
})();
