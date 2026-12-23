from backend.app.services.simulator import run_vvp

PATTERNS = [0, 1, 56, 120, 0x7FFF, 0x8000, 0xAAAA, 0xCCCC, 0xFFFF]

ALU_OPS = [
    ("101010", lambda x, y: 0),
    ("111111", lambda x, y: 1),
    ("111010", lambda x, y: -1),
    ("001100", lambda x, y: x),
    ("110000", lambda x, y: y),
    ("001101", lambda x, y: ~x),
    ("110001", lambda x, y: ~y),
    ("001111", lambda x, y: -x),
    ("110011", lambda x, y: -y),
    ("011111", lambda x, y: x + 1),
    ("110111", lambda x, y: y + 1),
    ("001110", lambda x, y: x - 1),
    ("110010", lambda x, y: y - 1),
    ("000010", lambda x, y: x + y),
    ("010011", lambda x, y: x - y),
    ("000111", lambda x, y: y - x),
    ("000000", lambda x, y: x & y),
    ("010101", lambda x, y: x | y),
]


def signed16(n: int) -> int:
    return n - 65536 if (n & 0x8000) else n


def main():
    checks = 0

    # Add16 (81 pares de fronteira) e Inc16
    for a in PATTERNS:
        got_inc = int(run_vvp("inc16.vvp", {"in": a}))
        assert got_inc == ((a + 1) & 0xFFFF), f"Inc16 falhou para {a}"
        checks += 1

        for b in PATTERNS:
            out_v, carry_v, ovf_v = map(int, run_vvp("add16.vvp", {"a": a, "b": b}).split())
            raw = a + b
            s_sum = signed16(a) + signed16(b)
            assert out_v == (raw & 0xFFFF)
            assert carry_v == (1 if raw >= 65536 else 0)
            assert ovf_v == (1 if (s_sum > 32767 or s_sum < -32768) else 0)
            checks += 1

    # ALU: 18 operações sobre 5x5 pares representativos (450 execuções reais em vvp)
    alu_sample = [0, 1, 56, 0x7FFF, 0xFFFF]
    for x in alu_sample:
        for y in alu_sample:
            for code, fn in ALU_OPS:
                zx, nx, zy, ny, f, no = map(int, code)
                out_v, zr_v, ng_v = map(
                    int,
                    run_vvp(
                        "alu.vvp",
                        {"x": x, "y": y, "zx": zx, "nx": nx, "zy": zy, "ny": ny, "f": f, "no": no},
                    ).split(),
                )
                exp = fn(x, y) & 0xFFFF
                assert (out_v, zr_v, ng_v) == (exp, int(exp == 0), int(exp >= 0x8000)), (
                    f"ALU {code} falhou para x={x}, y={y}"
                )
                checks += 1

    print(f"PASS: {checks} verificações no vvp (Add16, Inc16 e 18 ops da ALU)")


if __name__ == "__main__":
    main()
