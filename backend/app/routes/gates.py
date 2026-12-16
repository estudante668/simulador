from typing import Literal
import subprocess
from fastapi import APIRouter, HTTPException, Query
from backend.app.services.simulator import run_vvp

router = APIRouter(prefix="/api/gates", tags=["Portas Combinacionais"])

BinaryGate = Literal["and", "or", "nand", "nor", "xor", "xnor"]


@router.get("/not")
def simulate_not(
    a: int = Query(0, ge=0, le=1, description="Bit de entrada A (0 ou 1)"),
):
    try:
        result = run_vvp("not.vvp", {"a": a})
        return {
            "circuit": "NOT",
            "type": "combinational",
            "has_clock": False,
            "inputs": {"a": a},
            "outputs": {"y": int(result)},
        }
    except FileNotFoundError as e:
        raise HTTPException(status_code=500, detail=str(e))
    except subprocess.TimeoutExpired:
        raise HTTPException(status_code=504, detail="Timeout na simulação Verilog")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{gate}")
def simulate_binary_gate(
    gate: BinaryGate,
    a: int = Query(0, ge=0, le=1, description="Bit de entrada A (0 ou 1)"),
    b: int = Query(0, ge=0, le=1, description="Bit de entrada B (0 ou 1)"),
):
    try:
        result = run_vvp(f"{gate}.vvp", {"a": a, "b": b})
        return {
            "circuit": gate.upper(),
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
