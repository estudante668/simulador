# Simulador de Hardware (Verilog + FastAPI)

Simulador web de circuitos digitais que executa código **Verilog real** (`iverilog`/`vvp`) no servidor via **FastAPI** e exibe a resposta em um **diagrama de sinais em SVG** no navegador.

---

## Recursos Atuais

* **7 portas lógicas combinacionais em Verilog:** `NOT`, `AND`, `OR`, `NAND`, `NOR`, `XOR` e `XNOR`.
* **Simulação passo a passo (bancada de testes):** ajuste os bits de entrada e clique em **Simular Passo** para executar o binário `.vvp` e registrar o novo vetor (`V1`, `V2`, ...) no histórico.
* **Diagrama de sinais em SVG:** trilhas separadas para bits de entrada e saída com marcação explícita de níveis `0` e `1`.
* **Arquitetura pronta para lógica sequencial:** o contrato da API (`type`, `has_clock`) e o motor de ondas já suportam a inclusão futura de circuitos síncronos com clock.
* **Deploy padronizado:** `Makefile` para compilação automatizada e `Dockerfile` configurado na porta `7860` (compatível com Hugging Face Spaces).

---

## Arquitetura

```text
Frontend (HTML/CSS/JS + SVG) ──HTTP/JSON──▶ Backend (FastAPI) ──subprocess──▶ Motor Verilog (iverilog / vvp)
```

### Estrutura de Pastas

```text
simulador-de-hardware/
├── backend/
│   ├── app/
│   │   ├── routes/gates.py       # Rotas REST (/api/gates/not e /api/gates/{gate})
│   │   ├── services/simulator.py # Execução segura do vvp e leitura da saída
│   │   └── main.py               # Aplicação FastAPI e arquivos estáticos
│   └── requirements.txt
├── build/                        # Binários compilados (.vvp) — ignorados no Git
├── docs/                         # Documentação técnica e diagramas
├── frontend/
│   ├── css/style.css
│   ├── js/app.js                 # Registro CIRCUITS, controle de passos e SVG
│   └── index.html
├── rtl/
│   └── gates/                    # Módulos Verilog sintetizáveis (not, and, or, nand, nor, xor, xnor)
├── tb/
│   └── gates/                    # Testbenches (*_tb.v) com $value$plusargs e $finish(0)
├── Dockerfile
├── Makefile
├── README.md
└── .gitignore
```

---

## Como Executar Localmente

### Pré-requisitos
* **Icarus Verilog** (`iverilog` e `vvp`)
* **GNU Make**
* **Python 3.10+**

### Passo a passo

```bash
# 1. Clone o repositório
git clone [https://github.com/estudante668/simulador.git](https://github.com/estudante668/simulador.git)
cd simulador

# 2. Crie e ative o ambiente virtual Python
python3 -m venv .venv
source .venv/bin/activate
pip install -r backend/requirements.txt

# 3. Compile todos os módulos Verilog e rode o teste rápido no terminal
make test

# 4. Inicie o servidor web (porta 7860)
make run
```

Acesse no navegador:
* **Simulador:** `http://127.0.0.1:7860`
* **Documentação interativa da API (Swagger):** `http://127.0.0.1:7860/docs`

### Comandos do `Makefile`

| Comando | O que faz |
| :--- | :--- |
| `make build` | Compila todos os pares `rtl/gates/*.v` + `tb/gates/*_tb.v` em `build/*.vvp` |
| `make test` | Compila e valida as 7 portas direto no terminal via `vvp` |
| `make run` | Garante o build e sobe o Uvicorn em `0.0.0.0:7860` com `--reload` |
| `make clean` | Remove arquivos `.vvp` e `.vcd` gerados em `build/` |

---

## Contrato da API

* **Porta unária:** `GET /api/gates/not?a=1`
* **Portas binárias:** `GET /api/gates/{and|or|nand|nor|xor|xnor}?a=1&b=1`

Exemplo de resposta (`GET /api/gates/and?a=1&b=1`):

```json
{
  "circuit": "AND",
  "type": "combinational",
  "has_clock": false,
  "inputs": {
    "a": 1,
    "b": 1
  },
  "outputs": {
    "y": 1
  }
}
```

---

## Executar com Docker

```bash
docker build -t simulador-de-hardware .
docker run -p 7860:7860 simulador-de-hardware
```

---

## Próximos Passos (Roadmap)

- [x] Portas lógicas combinacionais básicas (`NOT`, `AND`, `OR`, `NAND`, `NOR`, `XOR`, `XNOR`)
- [x] Diagrama de sinais em SVG com simulação passo a passo
- [ ] Circuitos combinacionais compostos (`Mux`, `Demux`, `Half/Full Adder`, `ALU`)
- [ ] Circuitos sequenciais com clock (`DFF`, Registrador de 1 bit, Registradores N-bits e Contadores)
