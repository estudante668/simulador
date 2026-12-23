module ram16k_gate(
    input  wire [15:0]      in_val,
    input  wire             load,
    input  wire [13:0] address,
    input  wire             clk,
    output wire [15:0]      out
);
    reg [15:0] mem [0:16383];
    always @(posedge clk) begin
        if (load) mem[address] <= in_val;
    end
    assign out = mem[address];
endmodule
