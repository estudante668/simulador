import subprocess
from fastapi import APIRouter, HTTPException, Query
from backend.app.services.simulator import run_vvp

router = APIRouter(prefix="/api/sequential", tags=["Sequenciais (Clock)"])


def parse_bit_output(raw: str) -> int | None:
    return None if raw.strip().lower() == "x" else int(raw)


@router.get("/dff")
def simulate_dff(
    d: int = Query(0, ge=0, le=1, description="Bit de entrada D"),
    q: int = Query(-1, ge=-1, le=1, description="Estado Q anterior: 0, 1 ou -1 (X)"),
    clk_prev: int = Query(0, ge=0, le=1, description="Nível anterior do clock"),
    clk: int = Query(1, ge=0, le=1, description="Novo nível do clock"),
):
    try:
        result = run_vvp("dff.vvp", {"d": d, "q": q, "clk_prev": clk_prev, "clk": clk})
        return {
            "circuit": "DFF",
            "type": "sequential",
            "has_clock": True,
            "inputs": {"d": d},
            "clock": {"prev": clk_prev, "next": clk},
            "state_prev": {"q": None if q < 0 else q},
            "outputs": {"q": parse_bit_output(result)},
        }
    except FileNotFoundError as e:
        raise HTTPException(status_code=500, detail=str(e))
    except subprocess.TimeoutExpired:
        raise HTTPException(status_code=504, detail="Timeout na simulação Verilog")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/bit")
def simulate_bit(
    in_val: int = Query(0, alias="in", ge=0, le=1, description="Bit de entrada IN"),
    load: int = Query(0, ge=0, le=1, description="Habilita escrita (1=grava, 0=mantém)"),
    q: int = Query(-1, ge=-1, le=1, description="Estado Q anterior: 0, 1 ou -1 (X)"),
    clk_prev: int = Query(0, ge=0, le=1, description="Nível anterior do clock"),
    clk: int = Query(1, ge=0, le=1, description="Novo nível do clock"),
):
    try:
        result = run_vvp(
            "bit_reg.vvp",
            {"in": in_val, "load": load, "q": q, "clk_prev": clk_prev, "clk": clk},
        )
        return {
            "circuit": "BIT",
            "type": "sequential",
            "has_clock": True,
            "inputs": {"in": in_val, "load": load},
            "clock": {"prev": clk_prev, "next": clk},
            "state_prev": {"q": None if q < 0 else q},
            "outputs": {"q": parse_bit_output(result)},
        }
    except FileNotFoundError as e:
        raise HTTPException(status_code=500, detail=str(e))
    except subprocess.TimeoutExpired:
        raise HTTPException(status_code=504, detail="Timeout na simulação Verilog")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/register")
def simulate_register(
    in_val: int = Query(0, alias="in", ge=0, le=65535, description="Valor de entrada 16 bits (0 a 65535)"),
    load: int = Query(0, ge=0, le=1, description="Habilita escrita (1=grava, 0=mantém)"),
    q: int = Query(-1, ge=-1, le=65535, description="Estado anterior: 0..65535 ou -1 (X)"),
    clk_prev: int = Query(0, ge=0, le=1, description="Nível anterior do clock"),
    clk: int = Query(1, ge=0, le=1, description="Novo nível do clock"),
):
    try:
        result = run_vvp(
            "register16.vvp",
            {"in": in_val, "load": load, "q": q, "clk_prev": clk_prev, "clk": clk},
        )
        return {
            "circuit": "REGISTER",
            "type": "sequential",
            "has_clock": True,
            "inputs": {"in": in_val, "load": load},
            "clock": {"prev": clk_prev, "next": clk},
            "state_prev": {"q": None if q < 0 else q},
            "outputs": {"q": parse_bit_output(result)},
        }
    except FileNotFoundError as e:
        raise HTTPException(status_code=500, detail=str(e))
    except subprocess.TimeoutExpired:
        raise HTTPException(status_code=504, detail="Timeout na simulação Verilog")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/ram8")
def simulate_ram8(
    in_val: int = Query(0, alias="in", ge=0, le=65535, description="Valor de entrada 16 bits (0 a 65535)"),
    load: int = Query(0, ge=0, le=1, description="Habilita escrita (1=grava, 0=mantém)"),
    address: int = Query(0, ge=0, le=7, description="Endereço do registrador (0 a 7)"),
    q: int = Query(-1, ge=-1, le=65535, description="Estado anterior: 0..65535 ou -1 (X)"),
    clk_prev: int = Query(0, ge=0, le=1, description="Nível anterior do clock"),
    clk: int = Query(1, ge=0, le=1, description="Novo nível do clock"),
):
    try:
        result = run_vvp(
            "ram8.vvp",
            {"in": in_val, "load": load, "address": address, "q": q, "clk_prev": clk_prev, "clk": clk},
        )
        return {
            "circuit": "RAM8",
            "type": "sequential",
            "has_clock": True,
            "inputs": {"in": in_val, "load": load, "address": address},
            "clock": {"prev": clk_prev, "next": clk},
            "state_prev": {"q": None if q < 0 else q},
            "outputs": {"q": parse_bit_output(result)},
        }
    except FileNotFoundError as e:
        raise HTTPException(status_code=500, detail=str(e))
    except subprocess.TimeoutExpired:
        raise HTTPException(status_code=504, detail="Timeout na simulação Verilog")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/ram64")
def simulate_ram64(
    in_val: int = Query(0, alias="in", ge=0, le=65535),
    load: int = Query(0, ge=0, le=1),
    address: int = Query(0, ge=0, le=63),
    q: int = Query(-1, ge=-1, le=65535),
    clk_prev: int = Query(0, ge=0, le=1),
    clk: int = Query(1, ge=0, le=1),
):
    try:
        result = run_vvp(
            "ram64.vvp",
            {"in": in_val, "load": load, "address": address, "q": q, "clk_prev": clk_prev, "clk": clk},
        )
        return {
            "circuit": "RAM64",
            "type": "sequential",
            "has_clock": True,
            "inputs": {"in": in_val, "load": load, "address": address},
            "clock": {"prev": clk_prev, "next": clk},
            "state_prev": {"q": None if q < 0 else q},
            "outputs": {"q": parse_bit_output(result)},
        }
    except FileNotFoundError as e:
        raise HTTPException(status_code=500, detail=str(e))
    except subprocess.TimeoutExpired:
        raise HTTPException(status_code=504, detail="Timeout na simulação Verilog")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/ram512")
def simulate_ram512(
    in_val: int = Query(0, alias="in", ge=0, le=65535),
    load: int = Query(0, ge=0, le=1),
    address: int = Query(0, ge=0, le=511),
    q: int = Query(-1, ge=-1, le=65535),
    clk_prev: int = Query(0, ge=0, le=1),
    clk: int = Query(1, ge=0, le=1),
):
    try:
        result = run_vvp(
            "ram512.vvp",
            {"in": in_val, "load": load, "address": address, "q": q, "clk_prev": clk_prev, "clk": clk},
        )
        return {
            "circuit": "RAM512",
            "type": "sequential",
            "has_clock": True,
            "inputs": {"in": in_val, "load": load, "address": address},
            "clock": {"prev": clk_prev, "next": clk},
            "state_prev": {"q": None if q < 0 else q},
            "outputs": {"q": parse_bit_output(result)},
        }
    except FileNotFoundError as e:
        raise HTTPException(status_code=500, detail=str(e))
    except subprocess.TimeoutExpired:
        raise HTTPException(status_code=504, detail="Timeout na simulação Verilog")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/ram4k")
def simulate_ram4k(
    in_val: int = Query(0, alias="in", ge=0, le=65535),
    load: int = Query(0, ge=0, le=1),
    address: int = Query(0, ge=0, le=4095),
    q: int = Query(-1, ge=-1, le=65535),
    clk_prev: int = Query(0, ge=0, le=1),
    clk: int = Query(1, ge=0, le=1),
):
    try:
        result = run_vvp(
            "ram4k.vvp",
            {"in": in_val, "load": load, "address": address, "q": q, "clk_prev": clk_prev, "clk": clk},
        )
        return {
            "circuit": "RAM4K",
            "type": "sequential",
            "has_clock": True,
            "inputs": {"in": in_val, "load": load, "address": address},
            "clock": {"prev": clk_prev, "next": clk},
            "state_prev": {"q": None if q < 0 else q},
            "outputs": {"q": parse_bit_output(result)},
        }
    except FileNotFoundError as e:
        raise HTTPException(status_code=500, detail=str(e))
    except subprocess.TimeoutExpired:
        raise HTTPException(status_code=504, detail="Timeout na simulação Verilog")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/ram16k")
def simulate_ram16k(
    in_val: int = Query(0, alias="in", ge=0, le=65535),
    load: int = Query(0, ge=0, le=1),
    address: int = Query(0, ge=0, le=16383),
    q: int = Query(-1, ge=-1, le=65535),
    clk_prev: int = Query(0, ge=0, le=1),
    clk: int = Query(1, ge=0, le=1),
):
    try:
        result = run_vvp(
            "ram16k.vvp",
            {"in": in_val, "load": load, "address": address, "q": q, "clk_prev": clk_prev, "clk": clk},
        )
        return {
            "circuit": "RAM16K",
            "type": "sequential",
            "has_clock": True,
            "inputs": {"in": in_val, "load": load, "address": address},
            "clock": {"prev": clk_prev, "next": clk},
            "state_prev": {"q": None if q < 0 else q},
            "outputs": {"q": parse_bit_output(result)},
        }
    except FileNotFoundError as e:
        raise HTTPException(status_code=500, detail=str(e))
    except subprocess.TimeoutExpired:
        raise HTTPException(status_code=504, detail="Timeout na simulação Verilog")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/pc")
def simulate_pc(
    in_val: int = Query(0, alias="in", ge=0, le=65535),
    load: int = Query(0, ge=0, le=1),
    inc: int = Query(0, ge=0, le=1),
    reset: int = Query(0, ge=0, le=1),
    q: int = Query(-1, ge=-1, le=65535),
    clk_prev: int = Query(0, ge=0, le=1),
    clk: int = Query(1, ge=0, le=1),
):
    try:
        result = run_vvp(
            "pc.vvp",
            {"in": in_val, "load": load, "inc": inc, "reset": reset, "q": q, "clk_prev": clk_prev, "clk": clk},
        )
        return {
            "circuit": "PC",
            "type": "sequential",
            "has_clock": True,
            "inputs": {"in": in_val, "load": load, "inc": inc, "reset": reset},
            "clock": {"prev": clk_prev, "next": clk},
            "state_prev": {"q": None if q < 0 else q},
            "outputs": {"q": parse_bit_output(result)},
        }
    except FileNotFoundError as e:
        raise HTTPException(status_code=500, detail=str(e))
    except subprocess.TimeoutExpired:
        raise HTTPException(status_code=504, detail="Timeout na simulação Verilog")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
