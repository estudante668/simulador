module tb;
    reg [15:0] a, b, c, d;
    reg [1:0] sel;
    wire [15:0] y;

    mux4way16_gate dut (.a(a), .b(b), .c(c), .d(d), .sel(sel), .y(y));

    initial begin
        if (!$value$plusargs("a=%d", a)) a = 0;
        if (!$value$plusargs("b=%d", b)) b = 0;
        if (!$value$plusargs("c=%d", c)) c = 0;
        if (!$value$plusargs("d=%d", d)) d = 0;
        if (!$value$plusargs("sel=%d", sel)) sel = 0;
        #1;
        $display("%0d", y);
        $finish(0);
    end
endmodule
