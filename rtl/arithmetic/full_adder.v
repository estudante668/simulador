module full_adder(
    input wire a,
    input wire b,
    input wire cin,
    output wire sum,
    output wire carry
);
    wire s1, c1, c2;

    half_adder u_ha1 (.a(a), .b(b), .sum(s1), .carry(c1));
    half_adder u_ha2 (.a(s1), .b(cin), .sum(sum), .carry(c2));

    assign carry = c1 | c2;
endmodule
