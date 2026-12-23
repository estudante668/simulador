module ram4k_gate(
    input  wire [15:0]      in_val,
    input  wire             load,
    input  wire [11:0] address,
    input  wire             clk,
    output wire [15:0]      out
);
    reg [15:0] mem [0:4095];
    always @(posedge clk) begin
        if (load) mem[address] <= in_val;
    end
    assign out = mem[address];
endmodule
