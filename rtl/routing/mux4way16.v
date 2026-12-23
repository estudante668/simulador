module mux4way16_gate(
    input wire [15:0] a,
    input wire [15:0] b,
    input wire [15:0] c,
    input wire [15:0] d,
    input wire [1:0] sel,
    output wire [15:0] y
);
    wire [15:0] ab, cd;

    mux16_gate u_ab  (.a(a),  .b(b),  .sel(sel[0]), .y(ab));
    mux16_gate u_cd  (.a(c),  .b(d),  .sel(sel[0]), .y(cd));
    mux16_gate u_out (.a(ab), .b(cd), .sel(sel[1]), .y(y));
endmodule
