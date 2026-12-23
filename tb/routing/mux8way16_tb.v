module tb;
    reg [15:0] a, b, c, d, e, f, g, h;
    reg [2:0] sel;
    wire [15:0] y;

    mux8way16_gate dut (.a(a), .b(b), .c(c), .d(d), .e(e), .f(f), .g(g), .h(h), .sel(sel), .y(y));

    initial begin
        if (!$value$plusargs("a=%d", a)) a = 0;
        if (!$value$plusargs("b=%d", b)) b = 0;
        if (!$value$plusargs("c=%d", c)) c = 0;
        if (!$value$plusargs("d=%d", d)) d = 0;
        if (!$value$plusargs("e=%d", e)) e = 0;
        if (!$value$plusargs("f=%d", f)) f = 0;
        if (!$value$plusargs("g=%d", g)) g = 0;
        if (!$value$plusargs("h=%d", h)) h = 0;
        if (!$value$plusargs("sel=%d", sel)) sel = 0;
        #1;
        $display("%0d", y);
        $finish(0);
    end
endmodule
