module tb;
    reg [15:0] x, y;
    reg zx, nx, zy, ny, f, no;
    wire [15:0] out;
    wire zr, ng;
    reg [8*128:1] vcd_file;

    alu dut (
        .x(x), .y(y),
        .zx(zx), .nx(nx), .zy(zy), .ny(ny), .f(f), .no(no),
        .out(out), .zr(zr), .ng(ng)
    );

    initial begin
        if ($value$plusargs("vcd=%s", vcd_file)) begin
            $dumpfile(vcd_file);
            $dumpvars(0, tb);
        end
        if (!$value$plusargs("x=%d", x)) x = 0;
        if (!$value$plusargs("y=%d", y)) y = 0;
        if (!$value$plusargs("zx=%d", zx)) zx = 0;
        if (!$value$plusargs("nx=%d", nx)) nx = 0;
        if (!$value$plusargs("zy=%d", zy)) zy = 0;
        if (!$value$plusargs("ny=%d", ny)) ny = 0;
        if (!$value$plusargs("f=%d", f)) f = 0;
        if (!$value$plusargs("no=%d", no)) no = 0;
        #1;
        $display("%0d %0d %0d", out, zr, ng);
        #1;
        $finish(0);
    end
endmodule
