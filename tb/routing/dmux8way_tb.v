module tb;
    reg in_bit;
    reg [2:0] sel;
    wire a, b, c, d, e, f, g, h;

    dmux8way_gate dut (.in_bit(in_bit), .sel(sel), .a(a), .b(b), .c(c), .d(d), .e(e), .f(f), .g(g), .h(h));

    initial begin
        if (!$value$plusargs("in=%d", in_bit)) in_bit = 0;
        if (!$value$plusargs("sel=%d", sel)) sel = 0;
        #1;
        $display("%0d %0d %0d %0d %0d %0d %0d %0d", a, b, c, d, e, f, g, h);
        $finish(0);
    end
endmodule
