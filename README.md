# Hardware Web Simulator (Verilog + FastAPI)

![Verilog](https://img.shields.io/badge/HDL-Verilog-blue)
![FastAPI](https://img.shields.io/badge/Backend-FastAPI-009688)
![Linux](https://img.shields.io/badge/Linux-openSUSE-73BA25)
![Docker](https://img.shields.io/badge/Deploy-Docker-2496ED)
![Status](https://img.shields.io/badge/Status-Em%20desenvolvimento-orange)

Simulador web de circuitos digitais que executa módulos **Verilog reais** (`iverilog`/`vvp`) em um backend **FastAPI** e exibe os bits de entrada e resposta em um diagrama de sinais interativo em SVG no navegador.

## Circuitos desenvolvidos

### Módulo 01 — Portas lógicas elementares (Combinacional)

| Módulo | Arquivo RTL | Endpoint REST | Função |
|---|---|---|---|
| `not_gate` | `rtl/gates/not.v` | `GET /api/gates/not?a=` | Inversor lógico (`~a`) |
| `and_gate` | `rtl/gates/and.v` | `GET /api/gates/and?a=&b=` | Conjunção lógica (`a & b`) |
| `or_gate` | `rtl/gates/or.v` | `GET /api/gates/or?a=&b=` | Disjunção lógica (`a \| b`) |
| `nand_gate` | `rtl/gates/nand.v` | `GET /api/gates/nand?a=&b=` | Negação de AND (`~(a & b)`) |
| `nor_gate` | `rtl/gates/nor.v` | `GET /api/gates/nor?a=&b=` | Negação de OR (`~(a \| b)`) |
| `xor_gate` | `rtl/gates/xor.v` | `GET /api/gates/xor?a=&b=` | OU exclusivo (`a ^ b`) |
| `xnor_gate` | `rtl/gates/xnor.v` | `GET /api/gates/xnor?a=&b=` | Equivalência lógica (`~(a ^ b)`) |

### Módulo 02 — Roteamento de 1 bit (Combinacional)

| Módulo | Arquivo RTL | Endpoint REST | Função |
|---|---|---|---|
| `mux_gate` | `rtl/routing/mux.v` | `GET /api/routing/mux?a=&b=&sel=` | Multiplexador 2:1 (`sel ? b : a`) |
| `dmux_gate` | `rtl/routing/dmux.v` | `GET /api/routing/dmux?in=&sel=` | Demultiplexador 1:2 (`a = ~sel & in`, `b = sel & in`) |

Total: 9 circuitos combinacionais (7 portas lógicas e 2 circuitos de roteamento) compilados, testados via terminal (`make test`) e integrados à interface web.

## Fundamentos e arquitetura aplicados

- Separação entre código RTL sintetizável (`rtl/`) e bancadas de teste (`tb/`) com `$value$plusargs` e `$finish(0)`.
- Lógica combinacional (sem clock) com modelo de bancada passo a passo: preparação dos bits de entrada e disparo explícito da simulação (`V1`, `V2`, ...).
- Suporte a pinos seletores (`sel`) e múltiplas saídas simultâneas (`a`, `b` no `DMUX`) no mesmo contrato de API (`type`, `has_clock`, `inputs`, `outputs`), preparado para circuitos síncronos com clock.
- Visualização de sinais digitais em SVG com trilhas separadas para entradas e respostas e marcação dos níveis lógicos `0` e `1`.
- Empacotamento reproduzível com `Makefile` e `Dockerfile` na porta `7860` (compatível com Hugging Face Spaces).

```text
Frontend (HTML/CSS/JS + SVG) ──HTTP/JSON──▶ Backend (FastAPI) ──subprocess──▶ Icarus Verilog (iverilog / vvp)
```

## Estrutura principal

```text
simulador-de-hardware/
├── rtl/
│   ├── gates/          # not.v, and.v, or.v, nand.v, nor.v, xor.v, xnor.v
│   └── routing/        # mux.v, dmux.v
├── tb/
│   ├── gates/          # *_tb.v das portas lógicas
│   └── routing/        # mux_tb.v, dmux_tb.v
├── backend/
│   ├── app/
│   │   ├── routes/     # gates.py, routing.py
│   │   ├── services/   # simulator.py (execução segura do vvp)
│   │   └── main.py     # FastAPI + arquivos estáticos
│   └── requirements.txt
├── frontend/
│   ├── css/style.css
│   ├── js/app.js       # Registro CIRCUITS, controle de passos e renderização SVG
│   └── index.html
├── build/              # Binários .vvp gerados pelo Make (ignorados no Git)
├── docs/
├── Dockerfile
├── Makefile
├── .gitignore
└── README.md
```

## Compilação e testes

Ambiente: openSUSE, Vim, Icarus Verilog, GNU Make, Python 3 e Git.

```bash
# 1. Ambiente virtual e dependências Python
python3 -m venv .venv
source .venv/bin/activate
pip install -r backend/requirements.txt

# 2. Compilar e validar os 9 circuitos no terminal
make build      # Compila rtl/gates e rtl/routing em build/*.vvp
make test       # Executa os testbenches via vvp
make run        # Compila e inicia o servidor em http://127.0.0.1:7860
make clean      # Remove artefatos .vvp e .vcd de build/
```

Documentação interativa da API disponível em `[http://127.0.0.1:7860/docs](http://127.0.0.1:7860/docs)`. A simulação funcional via `iverilog`/`vvp` valida o comportamento lógico dos módulos, mas não modela atrasos físicos de propagação ou temporização em FPGA.

### Execução com Docker

```bash
docker build -t simulador-de-hardware .
docker run -p 7860:7860 simulador-de-hardware
```

## Roadmap

- [x] Estrutura padrão RTL/TB + API FastAPI + serviço seguro para `vvp`.
- [x] Portas lógicas combinacionais elementares (`NOT`, `AND`, `OR`, `NAND`, `NOR`, `XOR`, `XNOR`).
- [x] Interface web com simulação passo a passo e diagrama de sinais em SVG (`0` e `1`).
- [x] Roteamento combinacional de 1 bit (`MUX` 2:1 e `DMUX` 1:2).
- [ ] Barramentos de 16 bits (`Not16`, `And16`, `Or16`, `Mux16`, `Or8Way`, `Mux4Way16`, `Mux8Way16`, `DMux4Way`, `DMux8Way`).
- [ ] Aritmética digital (`HalfAdder`, `FullAdder`, `Add16`, `Inc16` e `ALU` de 16 bits).
- [ ] Circuitos sequenciais com clock (`DFF`, Registrador `Bit`, `Register16`, `RAM` e `PC`).
- [ ] Deploy contínuo em container no Hugging Face Spaces.

## Referências

- [Nand2Tetris — Projects 01, 02 e 03](https://www.nand2tetris.org/)
- *Digital Design and Computer Architecture* — Harris & Harris.
- *The Elements of Computing Systems* — Nisan & Schocken.
- [Icarus Verilog](https://steveicarus.github.io/iverilog/)
- [FastAPI](https://fastapi.tiangolo.com/)
- [GNU Make](https://www.gnu.org/software/make/manual/)

**Autor:** Fabricio — Ciência da Computação e Engenharia de Hardware.
