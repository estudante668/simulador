from pathlib import Path
import time
from fastapi import FastAPI, Request
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from backend.app.routes import assembler
from backend.app.routes import arithmetic, eda, gates, routing, sequential

ROOT_DIR = Path(__file__).resolve().parents[2]
FRONTEND_DIR = ROOT_DIR / "frontend"

app = FastAPI(
    title="Simulador de Hardware — Engenharia & Verificação HDL",
    description="Plataforma de co-simulação e verificação Verilog (iverilog/vvp) com FastAPI e hooks EDA",
    version="2.0.0",
)


@app.middleware("http")
async def add_timing_header(request: Request, call_next):
    start = time.perf_counter()
    response = await call_next(request)
    elapsed_ms = (time.perf_counter() - start) * 1000.0
    if request.url.path.startswith("/api/"):
        response.headers["X-Sim-Time-Ms"] = f"{elapsed_ms:.2f}"
    return response


app.include_router(gates.router)
app.include_router(routing.router)
app.include_router(arithmetic.router)
app.include_router(sequential.router)
app.include_router(eda.router)
app.include_router(assembler.router)

app.mount("/css", StaticFiles(directory=FRONTEND_DIR / "css"), name="css")
app.mount("/js", StaticFiles(directory=FRONTEND_DIR / "js"), name="js")


@app.get("/")
def serve_index():
    return FileResponse(FRONTEND_DIR / "index.html")
