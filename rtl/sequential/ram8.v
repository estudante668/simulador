module ram8_gate(
    input  wire [15:0] in_val,
    input  wire        load,
    input  wire [2:0]  address,
    input  wire        clk,
    output wire [15:0] out
);
    wire l0, l1, l2, l3, l4, l5, l6, l7;
    wire [15:0] r0, r1, r2, r3, r4, r5, r6, r7;

    dmux8way_gate u_dmux (
        .in_bit(load), .sel(address),
        .a(l0), .b(l1), .c(l2), .d(l3),
        .e(l4), .f(l5), .g(l6), .h(l7)
    );

    register16 u_r0 (.in(in_val), .load(l0), .clk(clk), .out(r0));
    register16 u_r1 (.in(in_val), .load(l1), .clk(clk), .out(r1));
    register16 u_r2 (.in(in_val), .load(l2), .clk(clk), .out(r2));
    register16 u_r3 (.in(in_val), .load(l3), .clk(clk), .out(r3));
    register16 u_r4 (.in(in_val), .load(l4), .clk(clk), .out(r4));
    register16 u_r5 (.in(in_val), .load(l5), .clk(clk), .out(r5));
    register16 u_r6 (.in(in_val), .load(l6), .clk(clk), .out(r6));
    register16 u_r7 (.in(in_val), .load(l7), .clk(clk), .out(r7));

    mux8way16_gate u_mux (
        .a(r0), .b(r1), .c(r2), .d(r3),
        .e(r4), .f(r5), .g(r6), .h(r7),
        .sel(address), .y(out)
    );
endmodule
