import subprocess
from fastapi import APIRouter, HTTPException, Query
from backend.app.services.simulator import run_vvp

router = APIRouter(prefix="/api/routing", tags=["Roteamento (MUX / DMUX)"])


def _run_safe(vvp_file: str, args: dict[str, int]) -> str:
    try:
        return run_vvp(vvp_file, args)
    except FileNotFoundError as e:
        raise HTTPException(status_code=500, detail=str(e))
    except subprocess.TimeoutExpired:
        raise HTTPException(status_code=504, detail="Timeout na simulação Verilog")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/mux")
def simulate_mux(
    a: int = Query(0, ge=0, le=1),
    b: int = Query(0, ge=0, le=1),
    sel: int = Query(0, ge=0, le=1),
):
    res = _run_safe("mux.vvp", {"a": a, "b": b, "sel": sel})
    return {
        "circuit": "MUX",
        "type": "combinational",
        "has_clock": False,
        "inputs": {"a": a, "b": b, "sel": sel},
        "outputs": {"y": int(res)},
    }


@router.get("/dmux")
def simulate_dmux(
    in_val: int = Query(0, alias="in", ge=0, le=1),
    sel: int = Query(0, ge=0, le=1),
):
    res = _run_safe("dmux.vvp", {"in": in_val, "sel": sel})
    parts = res.split()
    if len(parts) != 2:
        raise HTTPException(status_code=500, detail=f"Saída inesperada do DMUX: '{res}'")
    out_a, out_b = map(int, parts)
    return {
        "circuit": "DMUX",
        "type": "combinational",
        "has_clock": False,
        "inputs": {"in": in_val, "sel": sel},
        "outputs": {"a": out_a, "b": out_b},
    }


@router.get("/mux16")
def simulate_mux16(
    a: int = Query(0, ge=0, le=65535),
    b: int = Query(0, ge=0, le=65535),
    sel: int = Query(0, ge=0, le=1),
):
    res = _run_safe("mux16.vvp", {"a": a, "b": b, "sel": sel})
    return {
        "circuit": "MUX16",
        "type": "combinational",
        "has_clock": False,
        "inputs": {"a": a, "b": b, "sel": sel},
        "outputs": {"y": int(res)},
    }


@router.get("/mux4way16")
def simulate_mux4way16(
    a: int = Query(0, ge=0, le=65535),
    b: int = Query(0, ge=0, le=65535),
    c: int = Query(0, ge=0, le=65535),
    d: int = Query(0, ge=0, le=65535),
    sel: int = Query(0, ge=0, le=3),
):
    args = {"a": a, "b": b, "c": c, "d": d, "sel": sel}
    res = _run_safe("mux4way16.vvp", args)
    return {
        "circuit": "MUX4WAY16",
        "type": "combinational",
        "has_clock": False,
        "inputs": args,
        "outputs": {"y": int(res)},
    }


@router.get("/mux8way16")
def simulate_mux8way16(
    a: int = Query(0, ge=0, le=65535),
    b: int = Query(0, ge=0, le=65535),
    c: int = Query(0, ge=0, le=65535),
    d: int = Query(0, ge=0, le=65535),
    e: int = Query(0, ge=0, le=65535),
    f: int = Query(0, ge=0, le=65535),
    g: int = Query(0, ge=0, le=65535),
    h: int = Query(0, ge=0, le=65535),
    sel: int = Query(0, ge=0, le=7),
):
    args = {"a": a, "b": b, "c": c, "d": d, "e": e, "f": f, "g": g, "h": h, "sel": sel}
    res = _run_safe("mux8way16.vvp", args)
    return {
        "circuit": "MUX8WAY16",
        "type": "combinational",
        "has_clock": False,
        "inputs": args,
        "outputs": {"y": int(res)},
    }


@router.get("/dmux4way")
def simulate_dmux4way(
    in_val: int = Query(0, alias="in", ge=0, le=1),
    sel: int = Query(0, ge=0, le=3),
):
    res = _run_safe("dmux4way.vvp", {"in": in_val, "sel": sel})
    parts = list(map(int, res.split()))
    if len(parts) != 4:
        raise HTTPException(status_code=500, detail=f"Saída inesperada do DMux4Way: '{res}'")
    return {
        "circuit": "DMUX4WAY",
        "type": "combinational",
        "has_clock": False,
        "inputs": {"in": in_val, "sel": sel},
        "outputs": dict(zip(["a", "b", "c", "d"], parts)),
    }


@router.get("/dmux8way")
def simulate_dmux8way(
    in_val: int = Query(0, alias="in", ge=0, le=1),
    sel: int = Query(0, ge=0, le=7),
):
    res = _run_safe("dmux8way.vvp", {"in": in_val, "sel": sel})
    parts = list(map(int, res.split()))
    if len(parts) != 8:
        raise HTTPException(status_code=500, detail=f"Saída inesperada do DMux8Way: '{res}'")
    return {
        "circuit": "DMUX8WAY",
        "type": "combinational",
        "has_clock": False,
        "inputs": {"in": in_val, "sel": sel},
        "outputs": dict(zip(["a", "b", "c", "d", "e", "f", "g", "h"], parts)),
    }
