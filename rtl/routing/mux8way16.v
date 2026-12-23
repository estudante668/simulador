module mux8way16_gate(
    input wire [15:0] a, b, c, d, e, f, g, h,
    input wire [2:0] sel,
    output wire [15:0] y
);
    wire [15:0] low, high;

    mux4way16_gate u_low  (.a(a), .b(b), .c(c), .d(d), .sel(sel[1:0]), .y(low));
    mux4way16_gate u_high (.a(e), .b(f), .c(g), .d(h), .sel(sel[1:0]), .y(high));
    mux16_gate     u_out  (.a(low), .b(high), .sel(sel[2]), .y(y));
endmodule
