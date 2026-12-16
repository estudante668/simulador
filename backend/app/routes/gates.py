from fastapi import APIRouter, HTTPException, Query
import subprocess
from backend.app.services.simulator import run_vvp

router = APIRouter(prefix="/api/gates", tags=["Portas Lógicas"])


@router.get("/and")
def simulate_and(
    a: int = Query(0, ge=0, le=1, description="Bit de entrada A (0 ou 1)"),
    b: int = Query(0, ge=0, le=1, description="Bit de entrada B (0 ou 1)"),
):
    try:
        result = run_vvp("and.vvp", {"a": a, "b": b})
        return {
            "circuit": "AND",
            "type": "combinational",
            "has_clock": False,
            "inputs": {"a": a, "b": b},
            "outputs": {"y": int(result)},
        }
    except FileNotFoundError as e:
        raise HTTPException(status_code=500, detail=str(e))
    except subprocess.TimeoutExpired:
        raise HTTPException(status_code=504, detail="Timeout na simulação Verilog")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
