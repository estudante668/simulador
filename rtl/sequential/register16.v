`timescale 1ns/1ps
`default_nettype none

module register16(
    input wire clk,
    input wire [15:0] in,
    input wire load,
    output wire [15:0] out
);
    genvar i;
    generate
        for (i = 0; i < 16; i = i + 1) begin : gen_bits
            bit_reg u_bit (
                .clk(clk),
                .in_bit(in[i]),
                .load(load),
                .q(out[i])
            );
        end
    endgenerate
endmodule

`default_nettype wire
