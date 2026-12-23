module tb;
    reg [15:0] a, b;
    wire [15:0] y;

    and16_gate dut (.a(a), .b(b), .y(y));

    initial begin
        if (!$value$plusargs("a=%d", a)) a = 0;
        if (!$value$plusargs("b=%d", b)) b = 0;
        #1;
        $display("%0d", y);
        $finish(0);
    end
endmodule
