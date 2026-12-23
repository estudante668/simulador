module pc_gate(
    input  wire [15:0] in_val,
    input  wire        load,
    input  wire        inc,
    input  wire        reset,
    input  wire        clk,
    output reg  [15:0] out
);
    wire [15:0] inc_out = out + 16'd1;
    wire [15:0] m_inc, m_load, m_reset;

    mux16_gate u_inc   (.a(out),    .b(inc_out), .sel(inc),   .y(m_inc));
    mux16_gate u_load  (.a(m_inc),  .b(in_val),  .sel(load),  .y(m_load));
    mux16_gate u_reset (.a(m_load), .b(16'd0),   .sel(reset), .y(m_reset));

    always @(posedge clk) begin
        out <= m_reset;
    end
endmodule
