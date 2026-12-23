// Modelo de Referência (Golden Model) em JavaScript para prévia instantânea e co-simulação.
'use strict';
const Logic = (() => {
  const word = n => n & 0xffff;
  const signed = n => (n & 0x8000) ? word(n) - 65536 : word(n);
  const and = (a, b) => a & b;
  const or = (a, b) => a | b;
  const nand = (a, b) => 1 ^ and(a, b);
  const xor = (a, b) => a ^ b;
  const not = a => 1 ^ a;
  const nor = (a, b) => not(or(a, b));
  const xnor = (a, b) => not(xor(a, b));
  const mux = (a, b, s) => or(and(a, not(s)), and(b, s));
  const dmux = (v, s) => [and(v, not(s)), and(v, s)];
  const not16 = a => word(~a);
  const and16 = (a, b) => word(a & b);
  const or16 = (a, b) => word(a | b);
  const mux16 = (a, b, s) => s ? word(b) : word(a);
  const or8way = a => Number((a & 255) !== 0);
  const mux4way16 = (a, b, c, d, s) => mux16(mux16(a, b, s & 1), mux16(c, d, s & 1), (s >> 1) & 1);
  const mux8way16 = (a, b, c, d, e, f, g, h, s) => mux16(mux4way16(a, b, c, d, s & 3), mux4way16(e, f, g, h, s & 3), (s >> 2) & 1);
  const dmux4way = (v, s) => dmux(v, (s >> 1) & 1).flatMap(x => dmux(x, s & 1));
  const dmux8way = (v, s) => dmux(v, (s >> 2) & 1).flatMap(x => dmux4way(x, s & 3));
  const halfAdder = (a, b) => ({ sum: xor(a, b), carry: and(a, b) });
  function fullAdder(a, b, cin) {
    const h1 = halfAdder(a, b), h2 = halfAdder(h1.sum, cin);

  return { sum: h2.sum, carry: or(h1.carry, h2.carry) };
  }
  function add16(a, b) {
    a = word(a); b = word(b);
    let sum = 0, carry = 0;
    const stages = [];
    for (let i = 0; i < 16; i++) {
      const x = (a >> i) & 1, y = (b >> i) & 1, cin = carry;
      const r = fullAdder(x, y, cin);
      sum |= r.sum << i; carry = r.carry;
      stages.push({ i, a: x, b: y, cin, sum: r.sum, carry });
    }
    return { out: word(sum), carry, overflow: Number(stages[15].cin !== carry), stages };
  }
  const inc16 = a => add16(a, 1).out;
  function alu(x, y, zx, nx, zy, ny, f, no) {
    const x0 = zx ? 0 : word(x), y0 = zy ? 0 : word(y);
    const X = nx ? not16(x0) : x0, Y = ny ? not16(y0) : y0;
    const result = f ? add16(X, Y).out : and16(X, Y);
    const out = no ? not16(result) : result;
    return { out, zr: Number(out === 0), ng: (out >> 15) & 1, x0, y0, X, Y, result };
  }
  function clockStep(state, clk, input, load = 1) {
    const rising = state.clk === 0 && clk === 1;
    return { clk, q: rising && load ? input : state.q };
  }
  const dff = (state, clk, d) => clockStep(state, clk, d, 1);
  const bit = (state, clk, input, load) => clockStep(state, clk, input, load);
  const register = (state, clk, input, load) => clockStep(state, clk, word(input), load);
  const ALU_OPS = [
    ['101010', '0'], ['111111', '1'], ['111010', '-1'], ['001100', 'X'], ['110000', 'Y'],
    ['001101', 'NOT X'], ['110001', 'NOT Y'], ['001111', '-X'], ['110011', '-Y'],
    ['011111', 'X+1'], ['110111', 'Y+1'], ['001110', 'X-1'], ['110010', 'Y-1'],
    ['000010', 'X+Y'], ['010011', 'X-Y'], ['000111', 'Y-X'], ['000000', 'X AND Y'], ['010101', 'X OR Y']
  ];
    function ram8(state, clk, inVal, load, address) {
    const addr = (address ?? 0) & 7;
    const mem = Array.isArray(state.mem) ? [...state.mem] : Array(8).fill(null);
    const rising = state.clk === 0 && clk === 1;
    if (rising && load === 1) mem[addr] = inVal & 0xFFFF;
    return { clk, mem, q: mem[addr] };
  }
    function ramN(state, clk, inVal, load, address, size) {
    const mask = size - 1;
    const addr = (address ?? 0) & mask;
    const mem = state.mem && typeof state.mem === 'object' ? { ...state.mem } : {};
    const rising = state.clk === 0 && clk === 1;
    if (rising && load === 1) mem[addr] = inVal & 0xFFFF;
    const q = addr in mem ? mem[addr] : null;
    return { clk, mem, q };
  }
    function pc(state, clk, inVal, load, inc, reset) {
    const rising = state.clk === 0 && clk === 1;
    let q = state.q;
    if (rising) {
      if (reset === 1) q = 0;
      else if (load === 1) q = inVal & 0xFFFF;
      else if (inc === 1) q = (q === null || q === undefined) ? null : (q + 1) & 0xFFFF;
    }
    return { clk, q };
  }
  return {
    word, signed, and, or, nand, xor, not, nor, xnor, mux, dmux,
    not16, and16, or16, mux16, or8way, mux4way16, mux8way16, dmux4way, dmux8way,
    halfAdder, fullAdder, add16, inc16, alu, dff, bit, register, ram8, ramN, pc, ALU_OPS
  };
})();
