module tb;
    reg [15:0] a, b;
    wire [15:0] out;
    wire carry, overflow;
    reg [8*128:1] vcd_file;

    add16 dut (.a(a), .b(b), .out(out));
    assign carry = dut.c[16];
    assign overflow = dut.c[15] ^ dut.c[16];

    initial begin
        if ($value$plusargs("vcd=%s", vcd_file)) begin
            $dumpfile(vcd_file);
            $dumpvars(0, tb);
        end
        if (!$value$plusargs("a=%d", a)) a = 0;
        if (!$value$plusargs("b=%d", b)) b = 0;
        #1;
        $display("%0d %0d %0d", out, carry, overflow);
        #1;
        $finish(0);
    end
endmodule
