from fastapi import APIRouter
from pydantic import BaseModel

router = APIRouter(prefix="/api/assembler", tags=["assembler"])

COMP_TABLE = {
    "0":   "0101010", "1":   "0111111", "-1":  "0111010",
    "D":   "0001100", "A":   "0110000", "!D":  "0001101",
    "!A":  "0110001", "-D":  "0001111", "-A":  "0110011",
    "D+1": "0011111", "A+1": "0110111", "D-1": "0001110",
    "A-1": "0110010", "D+A": "0000010", "A+D": "0000010",
    "D-A": "0010011", "A-D": "0000111", "D&A": "0000000",
    "A&D": "0000000", "D|A": "0010101", "A|D": "0010101",
    "M":   "1110000", "!M":  "1110001", "-M":  "1110011",
    "M+1": "1110111", "M-1": "1110010", "D+M": "1000010",
    "M+D": "1000010", "D-M": "1010011", "M-D": "1000111",
    "D&M": "1000000", "M&D": "1000000", "D|M": "1010101",
    "M|D": "1010101",
}

DEST_TABLE = {
    "":    "000", "M":   "001", "D":   "010", "MD":  "011",
    "DM":  "011", "A":   "100", "AM":  "101", "MA":  "101",
    "AD":  "110", "DA":  "110", "AMD": "111",
}

JUMP_TABLE = {
    "":    "000", "JGT": "001", "JEQ": "010", "JGE": "011",
    "JLT": "100", "JNE": "101", "JLE": "110", "JMP": "111",
}

PREDEFINED = {
    "SP": 0, "LCL": 1, "ARG": 2, "THIS": 3, "THAT": 4,
    "SCREEN": 16384, "KBD": 24576,
    **{f"R{i}": i for i in range(16)},
}


class AssembleRequest(BaseModel):
    code: str


@router.post("/assemble")
def assemble_hack(req: AssembleRequest):
    symbols = dict(PREDEFINED)
    user_symbols = {}
    cleaned = []
    errors = []

    # 1a passagem: limpar comentarios e mapear rotulos (LABEL)
    rom_addr = 0
    for line_no, raw in enumerate(req.code.splitlines(), start=1):
        line = raw.split("//", 1)[0].strip()
        if not line:
            continue
        if line.startswith("(") and line.endswith(")"):
            label = line[1:-1].strip()
            if not label:
                errors.append({"line_no": line_no, "source": raw, "message": "Rótulo vazio."})
            else:
                symbols[label] = rom_addr
                user_symbols[label] = {"address": rom_addr, "kind": "label (ROM)"}
        else:
            cleaned.append((line_no, rom_addr, line))
            rom_addr += 1

    # 2a passagem: traduzir instrucoes A e C para 16 bits
    next_var = 16
    instructions = []
    binary_lines = []

    for line_no, addr, line in cleaned:
        compact = line.replace(" ", "").replace("\t", "")
        if compact.startswith("@"):
            token = compact[1:]
            if not token:
                errors.append({"line_no": line_no, "source": line, "message": "Instrução A sem valor."})
                continue
            if token.isdigit():
                val = int(token)
                if val > 32767:
                    errors.append({"line_no": line_no, "source": line, "message": "Valor excede 15 bits (máx. 32767)."})
                    continue
            else:
                if token not in symbols:
                    symbols[token] = next_var
                    user_symbols[token] = {"address": next_var, "kind": "variável (RAM)"}
                    next_var += 1
                val = symbols[token]

            bits = f"0{val:015b}"
            binary_lines.append(bits)
            instructions.append({
                "rom_addr": addr,
                "line_no": line_no,
                "source": line,
                "type": "A",
                "binary": bits,
                "hex": f"0x{int(bits, 2):04X}",
                "fields": {"opcode": "0", "value_bits": bits[1:], "value_dec": val},
            })
        else:
            dest, rest = ("", compact)
            if "=" in compact:
                dest, rest = compact.split("=", 1)
            comp, jump = (rest, "")
            if ";" in rest:
                comp, jump = rest.split(";", 1)

            if dest not in DEST_TABLE:
                errors.append({"line_no": line_no, "source": line, "message": f"Destino inválido: '{dest}'"})
                continue
            if comp not in COMP_TABLE:
                errors.append({"line_no": line_no, "source": line, "message": f"Operação comp inválida: '{comp}'"})
                continue
            if jump not in JUMP_TABLE:
                errors.append({"line_no": line_no, "source": line, "message": f"Salto inválido: '{jump}'"})
                continue

            ac = COMP_TABLE[comp]
            d_bits = DEST_TABLE[dest]
            j_bits = JUMP_TABLE[jump]
            bits = f"111{ac}{d_bits}{j_bits}"
            binary_lines.append(bits)
            instructions.append({
                "rom_addr": addr,
                "line_no": line_no,
                "source": line,
                "type": "C",
                "binary": bits,
                "hex": f"0x{int(bits, 2):04X}",
                "fields": {
                    "opcode": "1", "unused": "11",
                    "a": ac[0], "c": ac[1:], "d": d_bits, "j": j_bits,
                    "dest": dest or "null", "comp": comp, "jump": jump or "null",
                },
            })

    return {
        "ok": len(errors) == 0,
        "instructions": instructions,
        "binary_lines": binary_lines,
        "symbols": user_symbols,
        "errors": errors,
    }
