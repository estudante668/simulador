(function () {
  const SAMPLES = {
    aula: `// Exemplo da Unit 4.3: RAM[100] = -1 e salto condicional
@100
M=-1
@21
D=A
@56
D-1;JEQ
@0
0;JMP`,
    loop: `// Soma 1 + 2 + ... + R0 e grava em R1
@i
M=1
@sum
M=0
(LOOP)
  @i
  D=M
  @R0
  D=D-M
  @STOP
  D;JGT
  @sum
  D=M
  @i
  D=D+M
  @sum
  M=D
  @i
  M=M+1
  @LOOP
  0;JMP
(STOP)
  @sum
  D=M
  @R1
  M=D
(END)
  @END
  0;JMP`,
    screen: `// Acende os 16 primeiros pixels da linha 3 da Tela (SCREEN + 96)
@SCREEN
D=A
@96
A=D+A
M=-1
(HALT)
  @HALT
  0;JMP`
  };

  let lastBinaryText = "";

  function findSidebar() {
    const all = Array.from(document.querySelectorAll("aside, nav, #sidebar, .sidebar"));
    if (all.length) return all[0];
    const pcBtn = Array.from(document.querySelectorAll("button")).find(b => b.textContent.trim() === "PC");
    return pcBtn ? pcBtn.parentElement : document.body;
  }

  function findMain() {
    return document.querySelector("main, #main, .main, .content") || document.body;
  }

  function renderColoredBits(inst) {
    if (inst.type === "A") {
      return `<span title="opcode A" style="color:#f472b6;font-weight:700;">0</span><span title="valor 15-bit (${inst.fields.value_dec})" style="color:#38bdf8;">${inst.fields.value_bits}</span>`;
    }
    const f = inst.fields;
    return [
      `<span title="opcode C" style="color:#f472b6;font-weight:700;">${f.opcode}</span>`,
      `<span title="bits não usados" style="color:#64748b;">${f.unused}</span>`,
      `<span title="a (0=A, 1=M)" style="color:#fbbf24;font-weight:700;">${f.a}</span>`,
      `<span title="comp (${f.comp})" style="color:#4ade80;">${f.c}</span>`,
      `<span title="dest (${f.dest})" style="color:#38bdf8;">${f.d}</span>`,
      `<span title="jump (${f.jump})" style="color:#c084fc;">${f.j}</span>`
    ].join(" ");
  }

  function initAssemblerUI() {
    if (document.getElementById("btnOpenAssembler")) return;
    const sidebar = findSidebar();
    const main = findMain();

    // Secao no menu lateral
    const groupTitle = document.createElement("div");
    groupTitle.textContent = "Project 04 · Linguagem de Máquina";
    groupTitle.style.cssText = "margin:16px 0 6px; padding:0 8px; font-size:11px; font-weight:700; color:#94a3b8; text-transform:uppercase; letter-spacing:.04em;";

    const navBtn = document.createElement("button");
    navBtn.id = "btnOpenAssembler";
    navBtn.type = "button";
    navBtn.textContent = "Hack Assembler (.asm → 16-bit)";
    navBtn.style.cssText = "width:100%; text-align:left; padding:8px 12px; border-radius:6px; border:1px solid #334155; background:#162233; color:#e2e8f0; cursor:pointer; font-size:13px;";

    sidebar.appendChild(groupTitle);
    sidebar.appendChild(navBtn);

    // Painel principal do Assembler
    const panel = document.createElement("section");
    panel.id = "hackAssemblerPanel";
    panel.style.cssText = "display:none; padding:20px; color:#e2e8f0; max-width:980px;";
    panel.innerHTML = `
      <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:10px; margin-bottom:14px;">
        <div>
          <h2 style="margin:0; font-size:20px;">Hack Assembler (.asm → 16-bit)</h2>
          <p style="margin:4px 0 0; font-size:13px; color:#94a3b8;">Tradução simbólica para código de máquina Hack (2 passagens: rótulos ROM + variáveis a partir de RAM[16]).</p>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <select id="asmSampleSelect" style="padding:6px 10px; border-radius:6px; background:#0f1722; color:#e2e8f0; border:1px solid #334155;">
            <option value="aula">Exemplo: Unit 4.3 (RAM[100] = -1)</option>
            <option value="loop">Exemplo: Loop Soma 1..R0</option>
            <option value="screen">Exemplo: Tela (SCREEN + 96)</option>
          </select>
          <button id="btnRunAssemble" type="button" style="padding:7px 14px; border-radius:6px; border:none; background:#2563eb; color:#fff; font-weight:600; cursor:pointer;">Montar (.asm → 16-bit)</button>
          <button id="btnDownloadHack" type="button" style="padding:7px 12px; border-radius:6px; border:1px solid #334155; background:#1e293b; color:#e2e8f0; cursor:pointer;">Baixar .hack</button>
        </div>
      </div>

      <textarea id="asmInput" rows="12" spellcheck="false" style="width:100%; box-sizing:border-box; padding:12px; border-radius:8px; border:1px solid #334155; background:#0b121c; color:#e2e8f0; font-family:monospace; font-size:14px; line-height:1.5;"></textarea>

      <div id="asmLegend" style="margin:10px 0; font-size:12px; color:#94a3b8; font-family:monospace;">
        Legenda C-inst:
        <span style="color:#f472b6;">opcode</span> ·
        <span style="color:#64748b;">11</span> ·
        <span style="color:#fbbf24;">a</span> ·
        <span style="color:#4ade80;">c1..c6 (comp)</span> ·
        <span style="color:#38bdf8;">d1..d3 (dest)</span> ·
        <span style="color:#c084fc;">j1..j3 (jump)</span>
      </div>

      <div id="asmErrors" style="display:none; margin:10px 0; padding:10px; border-radius:8px; border:1px solid #ef4444; background:#2a1215; color:#fca5a5; font-family:monospace; font-size:13px;"></div>

      <div style="display:grid; grid-template-columns:2fr 1fr; gap:14px; margin-top:12px;">
        <div style="border:1px solid #243242; border-radius:8px; overflow:hidden; background:#0f1722;">
          <table style="width:100%; border-collapse:collapse; font-size:13px; font-family:monospace;">
            <thead>
              <tr style="background:#141e2b; color:#94a3b8; text-align:left;">
                <th style="padding:7px 10px;">ROM</th>
                <th style="padding:7px 10px;">Assembly</th>
                <th style="padding:7px 10px;">Tipo</th>
                <th style="padding:7px 10px;">Binário (16-bit)</th>
                <th style="padding:7px 10px;">Hex</th>
              </tr>
            </thead>
            <tbody id="asmOutputBody"></tbody>
          </table>
        </div>

        <div style="border:1px solid #243242; border-radius:8px; padding:10px; background:#0f1722;">
          <strong style="font-size:13px; color:#cbd5e1;">Tabela de Símbolos</strong>
          <div id="asmSymbols" style="margin-top:8px; font-family:monospace; font-size:12px; color:#94a3b8;"></div>
        </div>
      </div>
    `;
    main.appendChild(panel);

    const inputEl = document.getElementById("asmInput");
    const sampleEl = document.getElementById("asmSampleSelect");
    inputEl.value = SAMPLES.aula;

    async function runAssemble() {
      const errBox = document.getElementById("asmErrors");
      const tbody = document.getElementById("asmOutputBody");
      const symBox = document.getElementById("asmSymbols");
      try {
        const resp = await fetch("/api/assembler/assemble", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code: inputEl.value })
        });
        const data = await resp.json();

        if (data.errors && data.errors.length) {
          errBox.style.display = "block";
          errBox.innerHTML = data.errors.map(e => `Linha ${e.line_no}: ${e.message} (${e.source})`).join("<br>");
        } else {
          errBox.style.display = "none";
        }

        lastBinaryText = (data.binary_lines || []).join("\n");
        tbody.innerHTML = (data.instructions || []).map(inst => `
          <tr style="border-top:1px solid #1e293b;">
            <td style="padding:6px 10px; color:#94a3b8;">${inst.rom_addr}</td>
            <td style="padding:6px 10px; color:#f8fafc;">${inst.source}</td>
            <td style="padding:6px 10px; color:#fbbf24;">${inst.type}</td>
            <td style="padding:6px 10px;">${renderColoredBits(inst)}</td>
            <td style="padding:6px 10px; color:#94a3b8;">${inst.hex}</td>
          </tr>
        `).join("");

        const entries = Object.entries(data.symbols || {});
        symBox.innerHTML = entries.length
          ? entries.map(([k, v]) => `<div style="display:flex; justify-content:space-between; padding:4px 0; border-bottom:1px solid #1e293b;"><span style="color:#e2e8f0;">${k}</span><span>${v.address} (${v.kind})</span></div>`).join("")
          : "Nenhum símbolo de usuário (apenas pré-definidos: R0..R15, SCREEN=16384, KBD=24576).";
      } catch (err) {
        errBox.style.display = "block";
        errBox.textContent = "Erro ao chamar /api/assembler/assemble: " + err.message;
      }
    }

    function showAssembler() {
      Array.from(main.children).forEach(el => {
        if (el !== panel) el.style.display = "none";
      });
      panel.style.display = "block";
      navBtn.style.background = "#1d4ed8";
      runAssemble();
    }

    function hideAssembler() {
      panel.style.display = "none";
      Array.from(main.children).forEach(el => {
        if (el !== panel) el.style.display = "";
      });
      navBtn.style.background = "#162233";
    }

    navBtn.addEventListener("click", showAssembler);
    sidebar.addEventListener("click", (e) => {
      const btn = e.target.closest("button");
      if (btn && btn !== navBtn) hideAssembler();
    });

    sampleEl.addEventListener("change", () => {
      inputEl.value = SAMPLES[sampleEl.value] || SAMPLES.aula;
      runAssemble();
    });

    document.getElementById("btnRunAssemble").addEventListener("click", runAssemble);
    document.getElementById("btnDownloadHack").addEventListener("click", () => {
      if (!lastBinaryText) return;
      const blob = new Blob([lastBinaryText + "\n"], { type: "text/plain" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "programa.hack";
      a.click();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAssemblerUI);
  } else {
    initAssemblerUI();
  }
})();
