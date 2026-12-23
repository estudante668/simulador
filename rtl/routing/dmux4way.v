module dmux4way_gate(
    input wire in_bit,
    input wire [1:0] sel,
    output wire a, b, c, d
);
    assign a = (sel == 2'b00) ? in_bit : 1'b0;
    assign b = (sel == 2'b01) ? in_bit : 1'b0;
    assign c = (sel == 2'b10) ? in_bit : 1'b0;
    assign d = (sel == 2'b11) ? in_bit : 1'b0;
endmodule
