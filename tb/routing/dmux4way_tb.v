module tb;
    reg in_bit;
    reg [1:0] sel;
    wire a, b, c, d;

    dmux4way_gate dut (.in_bit(in_bit), .sel(sel), .a(a), .b(b), .c(c), .d(d));

    initial begin
        if (!$value$plusargs("in=%d", in_bit)) in_bit = 0;
        if (!$value$plusargs("sel=%d", sel)) sel = 0;
        #1;
        $display("%0d %0d %0d %0d", a, b, c, d);
        $finish(0);
    end
endmodule
