module tb;
    reg a;
    wire y;

    not_gate dut (
        .a(a),
        .y(y)
    );

    initial begin
        if (!$value$plusargs("a=%d", a)) a = 0;
        #1;
        $display("%0d", y);
        $finish(0);
    end
endmodule
