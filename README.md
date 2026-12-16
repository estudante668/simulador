# Simulador de Hardware

Simulador web interativo para testar circuitos digitais reais escritos em **Verilog** (`iverilog`/`vvp`), expostos via API **FastAPI** e interface **HTML/CSS/JS**, pronto para deploy em **Docker** (Hugging Face Spaces).

## Arquitetura
`Frontend (HTML/CSS/JS)` → `Backend (FastAPI + Uvicorn)` → `Motor de Simulação (iverilog / vvp)`

## Estrutura de Pastas
```text
simulador-de-hardware/
├── rtl/          # Código Verilog sintetizável
├── tb/           # Testbenches
├── build/        # Binários compilados (.vvp)
├── docs/         # Diagramas e documentação técnica
├── backend/      # API FastAPI modular (routes + services)
├── frontend/     # Interface web
├── Makefile      # Automação de build, teste e execução
└── Dockerfile    # Imagem pronta para nuvem (porta 7860)
