module tb;
    reg in_bit, sel;
    wire a, b;

    dmux_gate dut (.in_bit(in_bit), .sel(sel), .a(a), .b(b));

    initial begin
        if (!$value$plusargs("in=%d", in_bit)) in_bit = 0;
        if (!$value$plusargs("sel=%d", sel)) sel = 0;
        #1;
        $display("%0d %0d", a, b);
        $finish(0);
    end
endmodule
