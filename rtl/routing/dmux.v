module dmux_gate(
    input wire in_bit,
    input wire sel,
    output wire a,
    output wire b
);
    assign a = (~sel) & in_bit;
    assign b = sel & in_bit;
endmodule
