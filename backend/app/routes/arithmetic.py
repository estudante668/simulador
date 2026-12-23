import subprocess
from fastapi import APIRouter, HTTPException, Query
from backend.app.services.simulator import run_vvp

router = APIRouter(prefix="/api/arithmetic", tags=["Aritmética (Somadores e ALU)"])


def _run_safe(vvp_file: str, args: dict[str, int]) -> str:
    try:
        return run_vvp(vvp_file, args)
    except FileNotFoundError as e:
        raise HTTPException(status_code=500, detail=str(e))
    except subprocess.TimeoutExpired:
        raise HTTPException(status_code=504, detail="Timeout na simulação Verilog")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/half-adder")
def simulate_half_adder(
    a: int = Query(0, ge=0, le=1),
    b: int = Query(0, ge=0, le=1),
):
    res = _run_safe("half_adder.vvp", {"a": a, "b": b})
    sum_bit, carry_bit = map(int, res.split())
    return {
        "circuit": "HALF_ADDER",
        "type": "combinational",
        "has_clock": False,
        "inputs": {"a": a, "b": b},
        "outputs": {"sum": sum_bit, "carry": carry_bit},
    }


@router.get("/full-adder")
def simulate_full_adder(
    a: int = Query(0, ge=0, le=1),
    b: int = Query(0, ge=0, le=1),
    cin: int = Query(0, ge=0, le=1),
):
    res = _run_safe("full_adder.vvp", {"a": a, "b": b, "cin": cin})
    sum_bit, carry_bit = map(int, res.split())
    return {
        "circuit": "FULL_ADDER",
        "type": "combinational",
        "has_clock": False,
        "inputs": {"a": a, "b": b, "cin": cin},
        "outputs": {"sum": sum_bit, "carry": carry_bit},
    }


@router.get("/add16")
def simulate_add16(
    a: int = Query(0, ge=0, le=65535),
    b: int = Query(0, ge=0, le=65535),
):
    res = _run_safe("add16.vvp", {"a": a, "b": b})
    out_val, carry_bit, overflow_bit = map(int, res.split())
    return {
        "circuit": "ADD16",
        "type": "combinational",
        "has_clock": False,
        "inputs": {"a": a, "b": b},
        "outputs": {"out": out_val, "carry": carry_bit, "overflow": overflow_bit},
    }


@router.get("/inc16")
def simulate_inc16(
    in_val: int = Query(0, alias="in", ge=0, le=65535),
):
    res = _run_safe("inc16.vvp", {"in": in_val})
    return {
        "circuit": "INC16",
        "type": "combinational",
        "has_clock": False,
        "inputs": {"in": in_val},
        "outputs": {"out": int(res)},
    }


@router.get("/alu")
def simulate_alu(
    x: int = Query(0, ge=0, le=65535),
    y: int = Query(0, ge=0, le=65535),
    zx: int = Query(0, ge=0, le=1),
    nx: int = Query(0, ge=0, le=1),
    zy: int = Query(0, ge=0, le=1),
    ny: int = Query(0, ge=0, le=1),
    f: int = Query(1, ge=0, le=1),
    no: int = Query(0, ge=0, le=1),
):
    args = {"x": x, "y": y, "zx": zx, "nx": nx, "zy": zy, "ny": ny, "f": f, "no": no}
    res = _run_safe("alu.vvp", args)
    out_val, zr, ng = map(int, res.split())
    return {
        "circuit": "ALU",
        "type": "combinational",
        "has_clock": False,
        "inputs": args,
        "outputs": {"out": out_val, "zr": zr, "ng": ng},
    }
