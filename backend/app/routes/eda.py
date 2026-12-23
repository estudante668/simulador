import shutil
from pathlib import Path
from fastapi import APIRouter
from backend.app.services.simulator import BUILD_DIR

router = APIRouter(prefix="/api/eda", tags=["Engenharia & Toolchain EDA"])

EDA_TOOLS = ("iverilog", "vvp", "gtkwave", "yosys", "verilator", "nextpnr-ice40")


@router.get("/status")
def eda_status():
    tools = {name: shutil.which(name) is not None for name in EDA_TOOLS}
    bins = sorted(p.stem for p in Path(BUILD_DIR).glob("*.vvp")) if BUILD_DIR.exists() else []
    vcds = sorted(p.name for p in Path(BUILD_DIR).glob("*.vcd")) if BUILD_DIR.exists() else []
    return {
        "tools": tools,
        "compiled_circuits": len(bins),
        "binaries": bins,
        "vcd_files": vcds,
    }
