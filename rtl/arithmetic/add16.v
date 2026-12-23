module add16(
    input wire [15:0] a,
    input wire [15:0] b,
    output wire [15:0] out
);
    wire [16:0] c;
    assign c[0] = 1'b0;

    genvar i;
    generate
        for (i = 0; i < 16; i = i + 1) begin : gen_fa
            full_adder u_fa (
                .a(a[i]),
                .b(b[i]),
                .cin(c[i]),
                .sum(out[i]),
                .carry(c[i + 1])
            );
        end
    endgenerate
endmodule
