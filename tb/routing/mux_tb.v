module tb;
    reg a, b, sel;
    wire y;

    mux_gate dut (.a(a), .b(b), .sel(sel), .y(y));

    initial begin
        if (!$value$plusargs("a=%d", a)) a = 0;
        if (!$value$plusargs("b=%d", b)) b = 0;
        if (!$value$plusargs("sel=%d", sel)) sel = 0;
        #1;
        $display("%0d", y);
        $finish(0);
    end
endmodule
