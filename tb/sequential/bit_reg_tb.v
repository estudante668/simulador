`timescale 1ns/1ps
`default_nettype none

module tb;
    reg clk;
    reg in_b;
    reg load_b;
    wire q_out;

    integer in_val, load_val, q_prev, clk_prev, clk_next;

    bit_reg dut (
        .clk(clk),
        .in_bit(in_b),
        .load(load_b),
        .q(q_out)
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
            in_b = q_prev[0];
            load_b = 1'b1;
            #1;
            clk = 1'b1;
            #1;
        end

        clk = clk_prev[0];
        in_b = in_val[0];
        load_b = load_val[0];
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
