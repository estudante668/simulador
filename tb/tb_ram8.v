`timescale 1ns/1ps
module tb_ram8;
    reg  [15:0] in_val;
    reg         load;
    reg  [2:0]  address;
    reg         clk;
    wire [15:0] out;

    integer arg_in, arg_load, arg_addr, arg_q, arg_clk_prev, arg_clk, ok;

    ram8_gate dut (
        .in_val(in_val),
        .load(load),
        .address(address),
        .clk(clk),
        .out(out)
    );

    initial begin
        arg_in = 0; arg_load = 0; arg_addr = 0; arg_q = -1; arg_clk_prev = 0; arg_clk = 1;
        ok = $value$plusargs("in=%d", arg_in);
        ok = $value$plusargs("load=%d", arg_load);
        ok = $value$plusargs("address=%d", arg_addr);
        ok = $value$plusargs("q=%d", arg_q);
        ok = $value$plusargs("clk_prev=%d", arg_clk_prev);
        ok = $value$plusargs("clk=%d", arg_clk);

        address = arg_addr[2:0];
        if (arg_q >= 0) begin
            clk = 0; load = 1; in_val = arg_q[15:0];
            #5; clk = 1; #5; clk = 0; #5;
        end

        clk = arg_clk_prev[0];
        in_val = arg_in[15:0];
        load = arg_load[0];
        address = arg_addr[2:0];
        #5;
        clk = arg_clk[0];
        #5;

        if (^out === 1'bx)
            $display("x");
        else
            $display("%0d", out);
        $finish;
    end
endmodule
