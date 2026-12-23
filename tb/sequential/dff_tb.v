`timescale 1ns/1ps
`default_nettype none

module tb;
    reg clk;
    reg d_in;
    wire q_out;

    integer d_val, q_prev, clk_prev, clk_next;

    dff_gate dut (
        .clk(clk),
        .d(d_in),
        .q(q_out)
    );

    initial begin
        d_val    = 0;
        q_prev   = -1;
        clk_prev = 0;
        clk_next = 1;

        if ($value$plusargs("d=%d", d_val)) ;
        if ($value$plusargs("q=%d", q_prev)) ;
        if ($value$plusargs("clk_prev=%d", clk_prev)) ;
        if ($value$plusargs("clk=%d", clk_next)) ;

        if (q_prev >= 0) begin
            clk = 1'b0;
            d_in = q_prev[0];
            #1;
            clk = 1'b1;
            #1;
        end

        clk = clk_prev[0];
        d_in = d_val[0];
        #1;

        clk = clk_next[0];
        #1;

        if (q_out === 1'bx)
            $display("x");
        else
            $display("%0d", q_out);

        $finish;
    end
endmodule

`default_nettype wire
