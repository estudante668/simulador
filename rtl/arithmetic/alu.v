module alu(
    input wire [15:0] x,
    input wire [15:0] y,
    input wire zx,
    input wire nx,
    input wire zy,
    input wire ny,
    input wire f,
    input wire no,
    output wire [15:0] out,
    output wire zr,
    output wire ng
);
    wire [15:0] x_z, x_not, x_pre;
    wire [15:0] y_z, y_not, y_pre;
    wire [15:0] xy_and, xy_add, f_out, out_not;

    mux16_gate u_zx     (.a(x), .b(16'd0), .sel(zx), .y(x_z));
    not16_gate u_nx_inv (.a(x_z), .y(x_not));
    mux16_gate u_nx     (.a(x_z), .b(x_not), .sel(nx), .y(x_pre));

    mux16_gate u_zy     (.a(y), .b(16'd0), .sel(zy), .y(y_z));
    not16_gate u_ny_inv (.a(y_z), .y(y_not));
    mux16_gate u_ny     (.a(y_z), .b(y_not), .sel(ny), .y(y_pre));

    and16_gate u_and    (.a(x_pre), .b(y_pre), .y(xy_and));
    add16      u_add    (.a(x_pre), .b(y_pre), .out(xy_add));
    mux16_gate u_f      (.a(xy_and), .b(xy_add), .sel(f), .y(f_out));

    not16_gate u_no_inv (.a(f_out), .y(out_not));
    mux16_gate u_no     (.a(f_out), .b(out_not), .sel(no), .y(out));

    assign zr = (out == 16'd0);
    assign ng = out[15];
endmodule
