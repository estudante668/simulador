`timescale 1ns/1ps
`default_nettype none

module tb;
    reg clk;
    reg [15:0] in_bus;
    reg load;
    wire [15:0] out_bus;

    integer in_val, load_val, q_prev, clk_prev, clk_next;

    register16 dut (
        .clk(clk),
        .in(in_bus),
        .load(load),
        .out(out_bus)
    );

    initial begin
        in_val   = 0;
        load_val = 0;
        q_prev   = -1;
        clk_prev = 0;
        clk_next = 1;

        if ($value$plusargs("in=%d", in_val)) ;
        if ($value$plusargs("load=%d", load_val)) ;
        if ($value$plusargs("q=%d", q_prev)) ;
        if ($value$plusargs("clk_prev=%d", clk_prev)) ;
        if ($value$plusargs("clk=%d", clk_next)) ;

        if (q_prev >= 0) begin
            clk = 1'b0;
            in_bus = q_prev[15:0];
            load = 1'b1;
            #1;
            clk = 1'b1;
            #1;
        end

        clk = clk_prev[0];
        in_bus = in_val[15:0];
        load = load_val[0];
        #1;

        clk = clk_next[0];
        #1;

        if (^out_bus === 1'bx)
            $display("x");
        else
            $display("%0d", out_bus);

        $finish;
    end
endmodule

`default_nettype wire
