import subprocess
from fastapi import APIRouter, HTTPException, Query
from backend.app.services.simulator import run_vvp

router = APIRouter(prefix="/api/routing", tags=["Roteamento (MUX / DMUX)"])


@router.get("/mux")
def simulate_mux(
    a: int = Query(0, ge=0, le=1, description="Bit de entrada A (sel=0)"),
    b: int = Query(0, ge=0, le=1, description="Bit de entrada B (sel=1)"),
    sel: int = Query(0, ge=0, le=1, description="Bit seletor (0=A, 1=B)"),
):
    try:
        result = run_vvp("mux.vvp", {"a": a, "b": b, "sel": sel})
        return {
            "circuit": "MUX",
            "type": "combinational",
            "has_clock": False,
            "inputs": {"a": a, "b": b, "sel": sel},
            "outputs": {"y": int(result)},
        }
    except FileNotFoundError as e:
        raise HTTPException(status_code=500, detail=str(e))
    except subprocess.TimeoutExpired:
        raise HTTPException(status_code=504, detail="Timeout na simulação Verilog")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/dmux")
def simulate_dmux(
    in_val: int = Query(0, alias="in", ge=0, le=1, description="Bit de entrada IN"),
    sel: int = Query(0, ge=0, le=1, description="Bit seletor (0->a, 1->b)"),
):
    try:
        result = run_vvp("dmux.vvp", {"in": in_val, "sel": sel})
        parts = result.split()
        if len(parts) != 2:
            raise RuntimeError(f"Saída inesperada do DMUX: '{result}'")

        out_a, out_b = map(int, parts)
        return {
            "circuit": "DMUX",
            "type": "combinational",
            "has_clock": False,
            "inputs": {"in": in_val, "sel": sel},
            "outputs": {"a": out_a, "b": out_b},
        }
    except FileNotFoundError as e:
        raise HTTPException(status_code=500, detail=str(e))
    except subprocess.TimeoutExpired:
        raise HTTPException(status_code=504, detail="Timeout na simulação Verilog")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
