module inc16(
    input wire [15:0] in_bus,
    output wire [15:0] out
);
    add16 u_add (
        .a(in_bus),
        .b(16'd1),
        .out(out)
    );
endmodule
