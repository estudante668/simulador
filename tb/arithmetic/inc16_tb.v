module tb;
    reg [15:0] in_bus;
    wire [15:0] out;
    reg [8*128:1] vcd_file;

    inc16 dut (.in_bus(in_bus), .out(out));

    initial begin
        if ($value$plusargs("vcd=%s", vcd_file)) begin
            $dumpfile(vcd_file);
            $dumpvars(0, tb);
        end
        if (!$value$plusargs("in=%d", in_bus)) in_bus = 0;
        #1;
        $display("%0d", out);
        #1;
        $finish(0);
    end
endmodule
