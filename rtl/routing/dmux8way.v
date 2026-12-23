module dmux8way_gate(
    input wire in_bit,
    input wire [2:0] sel,
    output wire a, b, c, d, e, f, g, h
);
    wire low_en  = (~sel[2]) & in_bit;
    wire high_en = sel[2] & in_bit;

    dmux4way_gate u_low  (.in_bit(low_en),  .sel(sel[1:0]), .a(a), .b(b), .c(c), .d(d));
    dmux4way_gate u_high (.in_bit(high_en), .sel(sel[1:0]), .a(e), .b(f), .c(g), .d(h));
endmodule
