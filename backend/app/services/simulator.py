from pathlib import Path
import subprocess

ROOT_DIR = Path(__file__).resolve().parents[3]
BUILD_DIR = ROOT_DIR / "build"


def run_vvp(vvp_filename: str, args: dict[str, int]) -> str:
    vvp_path = BUILD_DIR / vvp_filename
    if not vvp_path.exists():
        raise FileNotFoundError(
            f"Binário '{vvp_filename}' não encontrado em {BUILD_DIR}. Rode 'make build' antes."
        )

    plusargs = [f"+{key}={val}" for key, val in args.items()]
    output = subprocess.check_output(
        ["vvp", str(vvp_path), *plusargs],
        text=True,
        timeout=5,
    )

    lines = [line.strip() for line in output.splitlines() if line.strip()]
    if not lines:
        raise RuntimeError(f"Simulação '{vvp_filename}' não retornou nenhuma saída.")

    return lines[0]
