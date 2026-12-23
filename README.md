# Simulador de Hardware Digital (Nand2Tetris + Verilog/FastAPI)

Simulador web interativo de arquitetura de computadores construído do zero, combinando prévia funcional em JavaScript com execução HDL real em Icarus Verilog (`iverilog`/`vvp`) via FastAPI.

## Estrutura do Projeto

- `rtl/gates/` — Project 01: portas lógicas básicas e versões 16-bit
- `rtl/routing/` — Project 01: MUX, DMUX, Mux16, Mux4Way16, Mux8Way16, DMux4Way, DMux8Way
- `rtl/arithmetic/` — Project 02: HalfAdder, FullAdder, Add16, Inc16, ALU
- `rtl/sequential/` — Project 03: DFF, Bit, Register, RAM8, RAM64, RAM512, RAM4K, RAM16K
- `tb/` — Testbenches parametrizados via `$value$plusargs` (Verilog-2005)
- `backend/` — API FastAPI que executa os binários `.vvp` compilados em `build/`
- `frontend/` — Interface web com diagramas, clock Tick/Tock e tabela interativa de memória

## Família de Memórias RAM (Project 03)

| Chip | Registradores (n) | Endereço (k bits) | Estrutura RTL |
| :--- | :---: | :---: | :--- |
| DFF | 1 bit | — | Flip-flop tipo D (borda de subida) |
| Bit | 1 bit | — | Mux + DFF com controle LOAD |
| Register | 1 x 16 bits | — | 16x Bit em paralelo |
| RAM8 | 8 x 16 bits | 3 | DMux8Way + 8x Register + Mux8Way16 |
| RAM64 | 64 x 16 bits | 6 | DMux8Way + 8x RAM8 + Mux8Way16 |
| RAM512 | 512 x 16 bits | 9 | DMux8Way + 8x RAM64 + Mux8Way16 |
| RAM4K | 4096 x 16 bits | 12 | Array síncrono 16-bit (Block RAM) |
| RAM16K | 16384 x 16 bits | 14 | Array síncrono 16-bit (Block RAM) |

## Como executar localmente

1. Instale Python 3.10+ (com FastAPI/Uvicorn no `.venv`) e Icarus Verilog (`iverilog` e `vvp`).
2. Rode `make run` na raiz do projeto.
3. Acesse `[http://127.0.0.1:7860](http://127.0.0.1:7860)` no navegador.
