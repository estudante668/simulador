// Catálogo dos 25 circuitos com mapeamento 1:1 para RTL Verilog e endpoints FastAPI.
'use strict';
const Circuits = (() => {
  const L = Logic;
  const bit = (name, value = 0) => ({ name, width: 1, value });
  const word = (name, value = 0) => ({ name, width: 16, value });
  const sel = width => ({ name: 'SEL', width, value: 0 });
  const output = (name, value, width = 1) => ({ name, value, width });
  const lowerQuery = v => Object.fromEntries(Object.entries(v).map(([k, val]) => [k.toLowerCase(), val]));

  const c = (id, name, group, rtlPath, endpoint, inputs, description, formula, run, fromApi) => ({
    id, name, group, rtlPath, endpoint, inputs, description, formula, run,
    toQuery: (v, st) => lowerQuery(v),
    fromApi: fromApi || (o => [output('Y', o.y)]),
  });

  const gates = [
    ['and', 'AND', 'A & B', 'Conjunção: 1 somente quando as duas entradas são 1.'],
    ['or', 'OR', 'A | B', 'Disjunção: 1 quando pelo menos uma entrada é 1.'],
    ['nand', 'NAND', '~(A & B)', 'Inversão da saída AND.'],
    ['xor', 'XOR', 'A ^ B', '1 quando as entradas são diferentes.'],
    ['not', 'NOT', '~A', 'Inverte um bit.'],
    ['nor', 'NOR', '~(A | B)', 'Inversão da saída OR.'],
    ['xnor', 'XNOR', '~(A ^ B)', '1 quando as entradas são iguais.'],
  ].map(([id, name, formula, desc]) =>
    c(
      id, name, 1, `rtl/gates/${id}.v`, `/api/gates/${id}`,
      id === 'not' ? [bit('A', 1)] : [bit('A', 1), bit('B', 0)],
      desc, formula,
      v => [output('Y', L[id](v.A, v.B))]
    )
  );

  const words = n => Array.from({ length: n }, (_, i) => word('ABCDEFGH'[i], i === 0 ? 56 : 1000 + i));

  const muxes = [4, 8].map(n =>
    c(
      `mux${n}way16`, `Mux${n}Way16`, 1,
      `rtl/routing/mux${n}way16.v`, `/api/routing/mux${n}way16`,
      [...words(n), sel(Math.log2(n))],
      `Seleciona uma entre ${n} palavras de 16 bits.`, 'Y = entrada[SEL]',
      v => [output('Y', L[`mux${n}way16`](...('ABCDEFGH'.slice(0, n).split('').map(k => v[k])), v.SEL), 16)],
      o => [output('Y', o.y, 16)]
    )
  );

  const dmuxes = [4, 8].map(n =>
    c(
      `dmux${n}way`, `DMux${n}Way`, 1,
      `rtl/routing/dmux${n}way.v`, `/api/routing/dmux${n}way`,
      [bit('IN', 1), sel(Math.log2(n))],
      `Direciona IN para uma entre ${n} saídas.`, 'Saída[SEL] = IN; demais = 0',
      v => L[`dmux${n}way`](v.IN, v.SEL).map((x, i) => output('ABCDEFGH'[i], x)),
      o => 'abcdefgh'.slice(0, n).split('').map((k, i) => output('ABCDEFGH'[i], o[k]))
    )
  );

  const dffCircuit = {
    ...c(
      'dff', 'DFF', 3, 'rtl/sequential/dff.v', '/api/sequential/dff',
      [bit('D', 1)],
      'Captura D na borda de subida do clock; mantém Q em todas as outras condições.',
      'Q próximo = D se CLK sobe (0 → 1); senão Q anterior',
      null,
      o => [output('Q', o.q)]
    ),
    toQuery: (v, st) => ({
      d: v.D,
      q: st.lastEdge.q_prev === null ? -1 : st.lastEdge.q_prev,
      clk_prev: st.lastEdge.clk_prev,
      clk: st.lastEdge.clk,
    }),
  };

  const bitCircuit = {
    ...c(
      'bit', 'Bit', 3, 'rtl/sequential/bit_reg.v', '/api/sequential/bit',
      [bit('IN', 1), bit('LOAD', 1)],
      'Armazena IN na borda de subida somente se LOAD=1 (MUX + DFF).',
      'D = LOAD ? IN : Q; DFF armazena D na borda 0 → 1',
      null,
      o => [output('Q', o.q)]
    ),
    toQuery: (v, st) => ({
      in: v.IN,
      load: v.LOAD,
      q: st.lastEdge.q_prev === null ? -1 : st.lastEdge.q_prev,
      clk_prev: st.lastEdge.clk_prev,
      clk: st.lastEdge.clk,
    }),
  };


  const registerCircuit = {
    ...c(
      'register', 'Register', 3, 'rtl/sequential/register16.v', '/api/sequential/register',
      [word('IN', 17), bit('LOAD', 1)],
      'Registrador de 16 bits: armazena IN na borda de subida somente se LOAD=1 (16× Bit).',
      'OUT(t) = LOAD ? IN(t-1) : OUT(t-1) na borda 0 → 1',
      null,
      o => [output('OUT', o.q, 16)]
    ),
    toQuery: (v, st) => ({
      in: v.IN,
      load: v.LOAD,
      q: st.lastEdge.q_prev === null ? -1 : st.lastEdge.q_prev,
      clk_prev: st.lastEdge.clk_prev,
      clk: st.lastEdge.clk,
    }),
  };

  const ram8Circuit = {
    ...c(
      'ram8', 'RAM8', 3, 'rtl/sequential/ram8.v', '/api/sequential/ram8',
      [word('IN', 17), bit('LOAD', 1), word('ADDRESS', 0)],
      'Memória de 8 registradores de 16 bits (DMux8Way + 8× Register + Mux8Way16).',
      'OUT = RAM[ADDRESS]; se LOAD=1, grava IN em RAM[ADDRESS] na borda 0 → 1',
      null,
      o => [output('OUT', o.q, 16)]
    ),
    toQuery: (v, st) => ({
      in: v.IN,
      load: v.LOAD,
      address: (v.ADDRESS ?? 0) & 7,
      q: st.lastEdge.q_prev === null ? -1 : st.lastEdge.q_prev,
      clk_prev: st.lastEdge.clk_prev,
      clk: st.lastEdge.clk,
    }),
  };


  function makeRamCircuit(id, name, file, api, size, bits, desc) {
    const mask = size - 1;
    return {
      ...c(
        id, name, 3, file, api,
        [word('IN', 17), bit('LOAD', 1), word('ADDRESS', 0)],
        desc,
        `OUT = ${name}[ADDRESS]; se LOAD=1, grava IN em ${name}[ADDRESS] na borda 0 → 1`,
        null,
        o => [output('OUT', o.q, 16)]
      ),
      ramSize: size,
      ramBits: bits,
      toQuery: (v, st) => ({
        in: v.IN,
        load: v.LOAD,
        address: (v.ADDRESS ?? 0) & mask,
        q: st.lastEdge.q_prev === null ? -1 : st.lastEdge.q_prev,
        clk_prev: st.lastEdge.clk_prev,
        clk: st.lastEdge.clk,
      }),
    };
  }

  const ram64Circuit  = makeRamCircuit('ram64',  'RAM64',  'rtl/sequential/ram64.v',  '/api/sequential/ram64',  64,    6,  'Memória de 64 registradores de 16 bits (DMux8Way + 8× RAM8 + Mux8Way16).');
  const ram512Circuit = makeRamCircuit('ram512', 'RAM512', 'rtl/sequential/ram512.v', '/api/sequential/ram512', 512,   9,  'Memória de 512 registradores de 16 bits (DMux8Way + 8× RAM64 + Mux8Way16).');
  const ram4kCircuit  = makeRamCircuit('ram4k',  'RAM4K',  'rtl/sequential/ram4k.v',  '/api/sequential/ram4k',  4096,  12, 'Memória de 4096 registradores de 16 bits (endereço de 12 bits).');
  const ram16kCircuit = makeRamCircuit('ram16k', 'RAM16K', 'rtl/sequential/ram16k.v', '/api/sequential/ram16k', 16384, 14, 'Memória de 16384 registradores de 16 bits (endereço de 14 bits).');


  const pcCircuit = {
    ...c(
      'pc', 'PC', 3, 'rtl/sequential/pc.v', '/api/sequential/pc',
      [word('IN', 23), bit('LOAD', 0), bit('INC', 1), bit('RESET', 0)],
      'Program Counter de 16 bits com prioridade: RESET > LOAD > INC > mantém.',
      'if (reset) 0; else if (load) IN; else if (inc) OUT+1; else OUT',
      null,
      o => [output('OUT', o.q, 16)]
    ),
    toQuery: (v, st) => ({
      in: v.IN,
      load: v.LOAD,
      inc: v.INC,
      reset: v.RESET,
      q: st.lastEdge.q_prev === null ? -1 : st.lastEdge.q_prev,
      clk_prev: st.lastEdge.clk_prev,
      clk: st.lastEdge.clk,
    }),
  };

  return [
    ...gates,
    c('mux', 'MUX', 1, 'rtl/routing/mux.v', '/api/routing/mux', [bit('A', 0), bit('B', 1), sel(1)],
      'Seleciona uma entre duas entradas.', 'Y = (~SEL & A) | (SEL & B)',
      v => [output('Y', L.mux(v.A, v.B, v.SEL))]),
    c('dmux', 'DMUX', 1, 'rtl/routing/dmux.v', '/api/routing/dmux', [bit('IN', 1), sel(1)],
      'Direciona IN para A ou B.', 'A = IN & ~SEL; B = IN & SEL',
      v => L.dmux(v.IN, v.SEL).map((x, i) => output('AB'[i], x)),
      o => [output('A', o.a), output('B', o.b)]),
    c('not16', 'Not16', 1, 'rtl/gates/not16.v', '/api/gates/not16', [word('A', 56)],
      'Inversão bit a bit em uma palavra.', 'Y = ~A (16 bits)',
      v => [output('Y', L.not16(v.A), 16)], o => [output('Y', o.y, 16)]),
    c('and16', 'And16', 1, 'rtl/gates/and16.v', '/api/gates/and16', [word('A', 0xaaaa), word('B', 0xcccc)],
      'AND aplicado em paralelo aos 16 bits.', 'Y = A & B',
      v => [output('Y', L.and16(v.A, v.B), 16)], o => [output('Y', o.y, 16)]),
    c('or16', 'Or16', 1, 'rtl/gates/or16.v', '/api/gates/or16', [word('A', 0xaaaa), word('B', 0xcccc)],
      'OR aplicado em paralelo aos 16 bits.', 'Y = A | B',
      v => [output('Y', L.or16(v.A, v.B), 16)], o => [output('Y', o.y, 16)]),
    c('mux16', 'Mux16', 1, 'rtl/routing/mux16.v', '/api/routing/mux16', [...words(2), sel(1)],
      'Seleciona uma das duas palavras.', 'Y = SEL ? B : A',
      v => [output('Y', L.mux16(v.A, v.B, v.SEL), 16)], o => [output('Y', o.y, 16)]),
    c('or8way', 'Or8Way', 1, 'rtl/gates/or8way.v', '/api/gates/or8way', [{ name: 'A', width: 8, value: 128 }],
      'Redução OR dos oito bits.', 'Y = A[7] | ... | A[0]',
      v => [output('Y', L.or8way(v.A))]),
    ...muxes,
    ...dmuxes,
    c('half', 'HalfAdder', 2, 'rtl/arithmetic/half_adder.v', '/api/arithmetic/half-adder', [bit('A', 1), bit('B', 1)],
      'Soma dois bits; não recebe carry de entrada.', 'Sum = A ^ B; Carry = A & B',
      v => { const r = L.halfAdder(v.A, v.B); return [output('SUM', r.sum), output('CARRY', r.carry)]; },
      o => [output('SUM', o.sum), output('CARRY', o.carry)]),
    c('full', 'FullAdder', 2, 'rtl/arithmetic/full_adder.v', '/api/arithmetic/full-adder', [bit('A', 1), bit('B', 1), bit('CIN', 1)],
      'Soma dois bits e o carry anterior.', 'Sum = A ^ B ^ CIN; Cout = (A & B) | ((A ^ B) & CIN)',
      v => { const r = L.fullAdder(v.A, v.B, v.CIN); return [output('SUM', r.sum), output('CARRY', r.carry)]; },
      o => [output('SUM', o.sum), output('CARRY', o.carry)]),
    c('add16', 'Add16', 2, 'rtl/arithmetic/add16.v', '/api/arithmetic/add16', [word('A', 56), word('B', 120)],
      '16 full adders ligados em cadeia (Ripple-Carry). Carry e overflow são diagnósticos adicionais.',
      'OUT = (A + B) mod 65536',
      v => { const r = L.add16(v.A, v.B); return [output('OUT', r.out, 16), output('CARRY', r.carry), output('OVERFLOW', r.overflow)]; },
      o => [output('OUT', o.out, 16), output('CARRY', o.carry), output('OVERFLOW', o.overflow)]),
    c('inc16', 'Inc16', 2, 'rtl/arithmetic/inc16.v', '/api/arithmetic/inc16', [word('IN', 56)],
      'Incrementa uma palavra de 16 bits; 65535 volta a zero.', 'OUT = (IN + 1) mod 65536',
      v => [output('OUT', L.inc16(v.IN), 16)],
      o => [output('OUT', o.out, 16)]),
    c('alu', 'ALU', 2, 'rtl/arithmetic/alu.v', '/api/arithmetic/alu',
      [word('X', 56), word('Y', 10), bit('zx'), bit('nx'), bit('zy'), bit('ny'), bit('f', 1), bit('no')],
      'Pré-processa X e Y, seleciona AND ou ADD e pode inverter a saída. Flags ZR (zero) e NG (negativo).',
      'zx/nx → X; zy/ny → Y; f: AND/ADD; no: NOT',
      v => { const r = L.alu(v.X, v.Y, v.zx, v.nx, v.zy, v.ny, v.f, v.no); return [output('OUT', r.out, 16), output('ZR', r.zr), output('NG', r.ng)]; },
      o => [output('OUT', o.out, 16), output('ZR', o.zr), output('NG', o.ng)]),
    dffCircuit,
    bitCircuit,
    registerCircuit,
    ram8Circuit,
    ram64Circuit,
    ram512Circuit,
    ram4kCircuit,
    ram16kCircuit,
    pcCircuit,
  ];
})();
