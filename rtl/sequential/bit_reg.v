module bit_reg(
    input wire clk,
    input wire in_bit,
    input wire load,
    output wire q
);
    wire mux_out;

    mux_gate u_mux (.a(q), .b(in_bit), .sel(load), .y(mux_out));
    dff_gate u_dff (.clk(clk), .d(mux_out), .q(q));
endmodule
