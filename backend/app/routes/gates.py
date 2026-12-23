from typing import Literal
import subprocess
from fastapi import APIRouter, HTTPException, Query
from backend.app.services.simulator import run_vvp

router = APIRouter(prefix="/api/gates", tags=["Portas Combinacionais"])

BinaryGate = Literal["and", "or", "nand", "nor", "xor", "xnor"]


def _exec(vvp_file: str, circuit: str, inputs: dict[str, int]) -> dict:
    try:
        result = run_vvp(vvp_file, inputs)
        return {
            "circuit": circuit,
            "type": "combinational",
            "has_clock": False,
            "inputs": inputs,
            "outputs": {"y": int(result)},
        }
    except FileNotFoundError as e:
        raise HTTPException(status_code=500, detail=str(e))
    except subprocess.TimeoutExpired:
        raise HTTPException(status_code=504, detail="Timeout na simulação Verilog")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/not")
def simulate_not(
    a: int = Query(0, ge=0, le=1, description="Bit de entrada A (0 ou 1)"),
):
    return _exec("not.vvp", "NOT", {"a": a})


@router.get("/not16")
def simulate_not16(
    a: int = Query(0, ge=0, le=65535, description="Palavra de 16 bits A (0..65535)"),
):
    return _exec("not16.vvp", "NOT16", {"a": a})


@router.get("/and16")
def simulate_and16(
    a: int = Query(0, ge=0, le=65535, description="Palavra de 16 bits A"),
    b: int = Query(0, ge=0, le=65535, description="Palavra de 16 bits B"),
):
    return _exec("and16.vvp", "AND16", {"a": a, "b": b})


@router.get("/or16")
def simulate_or16(
    a: int = Query(0, ge=0, le=65535, description="Palavra de 16 bits A"),
    b: int = Query(0, ge=0, le=65535, description="Palavra de 16 bits B"),
):
    return _exec("or16.vvp", "OR16", {"a": a, "b": b})


@router.get("/or8way")
def simulate_or8way(
    a: int = Query(0, ge=0, le=255, description="Barramento de 8 bits A (0..255)"),
):
    return _exec("or8way.vvp", "OR8WAY", {"a": a})


@router.get("/{gate}")
def simulate_binary_gate(
    gate: BinaryGate,
    a: int = Query(0, ge=0, le=1, description="Bit de entrada A (0 ou 1)"),
    b: int = Query(0, ge=0, le=1, description="Bit de entrada B (0 ou 1)"),
):
    return _exec(f"{gate}.vvp", gate.upper(), {"a": a, "b": b})
