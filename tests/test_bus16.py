from backend.app.services.simulator import run_vvp

PATTERNS = [0, 1, 56, 120, 0x7FFF, 0x8000, 0xAAAA, 0xCCCC, 0xFFFF]


def main():
    checks = 0

    # Or8Way: exaustivo (256 combinações)
    for a in range(256):
        assert int(run_vvp("or8way.vvp", {"a": a})) == (1 if a > 0 else 0)
        checks += 1

    # Not16, And16, Or16 e Mux16 sobre padrões de fronteira
    for a in PATTERNS:
        assert int(run_vvp("not16.vvp", {"a": a})) == (0xFFFF ^ a)
        checks += 1
        for b in PATTERNS:
            assert int(run_vvp("and16.vvp", {"a": a, "b": b})) == (a & b)
            assert int(run_vvp("or16.vvp", {"a": a, "b": b})) == (a | b)
            checks += 2
            for sel in (0, 1):
                assert int(run_vvp("mux16.vvp", {"a": a, "b": b, "sel": sel})) == (b if sel else a)
                checks += 1

    # Mux4Way16 e Mux8Way16
    vals = [56, 120, 1002, 1003, 1004, 1005, 1006, 65535]
    keys = ["a", "b", "c", "d", "e", "f", "g", "h"]

    for sel in range(4):
        args = {keys[i]: vals[i] for i in range(4)}
        args["sel"] = sel
        assert int(run_vvp("mux4way16.vvp", args)) == vals[sel]
        checks += 1

    for sel in range(8):
        args = {keys[i]: vals[i] for i in range(8)}
        args["sel"] = sel
        assert int(run_vvp("mux8way16.vvp", args)) == vals[sel]
        checks += 1

    # DMux4Way e DMux8Way
    for in_bit in (0, 1):
        for sel in range(4):
            got = list(map(int, run_vvp("dmux4way.vvp", {"in": in_bit, "sel": sel}).split()))
            assert got == [in_bit if i == sel else 0 for i in range(4)]
            checks += 1
        for sel in range(8):
            got = list(map(int, run_vvp("dmux8way.vvp", {"in": in_bit, "sel": sel}).split()))
            assert got == [in_bit if i == sel else 0 for i in range(8)]
            checks += 1

    print(f"PASS: {checks} verificações no vvp (9 circuitos multi-bit / 16 bits)")


if __name__ == "__main__":
    main()
