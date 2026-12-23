from backend.app.services.simulator import run_vvp


def parse_seq(raw: str):
    return None if raw.strip().lower() == "x" else int(raw)


def main():
    checks = 0

    # 1. Portas combinacionais (7)
    for a in (0, 1):
        assert int(run_vvp("not.vvp", {"a": a})) == (1 - a)
        checks += 1
        for b in (0, 1):
            assert int(run_vvp("and.vvp", {"a": a, "b": b})) == (a & b)
            assert int(run_vvp("or.vvp", {"a": a, "b": b})) == (a | b)
            assert int(run_vvp("nand.vvp", {"a": a, "b": b})) == (1 ^ (a & b))
            assert int(run_vvp("nor.vvp", {"a": a, "b": b})) == (1 ^ (a | b))
            assert int(run_vvp("xor.vvp", {"a": a, "b": b})) == (a ^ b)
            assert int(run_vvp("xnor.vvp", {"a": a, "b": b})) == (1 ^ (a ^ b))
            checks += 6

    # 2. Roteamento 1 bit (MUX e DMUX)
    for a in (0, 1):
        for b in (0, 1):
            for sel in (0, 1):
                assert int(run_vvp("mux.vvp", {"a": a, "b": b, "sel": sel})) == (b if sel else a)
                checks += 1
        for sel in (0, 1):
            oa, ob = map(int, run_vvp("dmux.vvp", {"in": a, "sel": sel}).split())
            assert (oa, ob) == ((0, a) if sel else (a, 0))
            checks += 1

    # 3. Aritmética 1 bit (Half Adder e Full Adder)
    for a in (0, 1):
        for b in (0, 1):
            s, c = map(int, run_vvp("half_adder.vvp", {"a": a, "b": b}).split())
            assert 2 * c + s == a + b
            checks += 1
            for cin in (0, 1):
                fs, fc = map(int, run_vvp("full_adder.vvp", {"a": a, "b": b, "cin": cin}).split())
                assert 2 * fc + fs == a + b + cin
                checks += 1

    # 4. Sequenciais (DFF e BIT): matriz completa X/0/1 x clk_prev x clk x d/in (x load)
    for q_prev in (-1, 0, 1):
        q_val = None if q_prev < 0 else q_prev
        for clk_prev in (0, 1):
            for clk in (0, 1):
                rising = (clk_prev == 0 and clk == 1)
                for d in (0, 1):
                    got = parse_seq(
                        run_vvp("dff.vvp", {"d": d, "q": q_prev, "clk_prev": clk_prev, "clk": clk})
                    )
                    expected = d if rising else q_val
                    assert got == expected, f"DFF falhou: q={q_prev} clk={clk_prev}->{clk} d={d} got={got}"
                    checks += 1

                    for load in (0, 1):
                        got_b = parse_seq(
                            run_vvp(
                                "bit_reg.vvp",
                                {"in": d, "load": load, "q": q_prev, "clk_prev": clk_prev, "clk": clk},
                            )
                        )
                        expected_b = d if (rising and load == 1) else q_val
                        assert got_b == expected_b, (
                            f"BIT falhou: q={q_prev} clk={clk_prev}->{clk} in={d} load={load} got={got_b}"
                        )
                        checks += 1

    print(f"PASS: {checks} verificações exaustivas no vvp (13 circuitos de 1 bit)")


if __name__ == "__main__":
    main()
