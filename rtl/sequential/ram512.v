module ram512_gate(
    input  wire [15:0] in_val,
    input  wire        load,
    input  wire [8:0]  address,
    input  wire        clk,
    output wire [15:0] out
);
    wire l0, l1, l2, l3, l4, l5, l6, l7;
    wire [15:0] r0, r1, r2, r3, r4, r5, r6, r7;

    dmux8way_gate u_dmux (
        .in_bit(load), .sel(address[8:6]),
        .a(l0), .b(l1), .c(l2), .d(l3),
        .e(l4), .f(l5), .g(l6), .h(l7)
    );

    ram64_gate u_r0 (.in_val(in_val), .load(l0), .address(address[5:0]), .clk(clk), .out(r0));
    ram64_gate u_r1 (.in_val(in_val), .load(l1), .address(address[5:0]), .clk(clk), .out(r1));
    ram64_gate u_r2 (.in_val(in_val), .load(l2), .address(address[5:0]), .clk(clk), .out(r2));
    ram64_gate u_r3 (.in_val(in_val), .load(l3), .address(address[5:0]), .clk(clk), .out(r3));
    ram64_gate u_r4 (.in_val(in_val), .load(l4), .address(address[5:0]), .clk(clk), .out(r4));
    ram64_gate u_r5 (.in_val(in_val), .load(l5), .address(address[5:0]), .clk(clk), .out(r5));
    ram64_gate u_r6 (.in_val(in_val), .load(l6), .address(address[5:0]), .clk(clk), .out(r6));
    ram64_gate u_r7 (.in_val(in_val), .load(l7), .address(address[5:0]), .clk(clk), .out(r7));

    mux8way16_gate u_mux (
        .a(r0), .b(r1), .c(r2), .d(r3),
        .e(r4), .f(r5), .g(r6), .h(r7),
        .sel(address[8:6]), .y(out)
    );
endmodule
