module tb;
    reg a, b, cin;
    wire sum, carry;

    full_adder dut (.a(a), .b(b), .cin(cin), .sum(sum), .carry(carry));

    initial begin
        if (!$value$plusargs("a=%d", a)) a = 0;
        if (!$value$plusargs("b=%d", b)) b = 0;
        if (!$value$plusargs("cin=%d", cin)) cin = 0;
        #1;
        $display("%0d %0d", sum, carry);
        $finish(0);
    end
endmodule
