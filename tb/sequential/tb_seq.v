`timescale 1ns/1ps
`default_nettype none

module tb_seq;

    reg clk;
    reg d, in, load;
    reg [15:0] in16;

    wire q_dff, out_bit;
    wire [15:0] out_reg16;

    reg [8*16-1:0] porta;

    // Instancias
    dff_gate   u_dff   (.clk(clk), .d(d), .q(q_dff));
    bit_reg    u_bit   (.clk(clk), .in_bit(in), .load(load), .q(out_bit));
    register16 u_reg16 (.clk(clk), .in(in16), .load(load), .out(out_reg16));

    // Clock: periodo de 10ns
    initial clk = 0;
    always #5 clk = ~clk;

    initial begin
        if (!$value$plusargs("porta=%s", porta))
            $fatal(1, "Informe +porta=DFF, BIT ou REGISTER");

        $display("=========================================");
        $display("TESTE SEQUENCIAL: %s", porta);
        $display("=========================================");

        case (porta)
            "DFF": begin
                $display("CICLO | D | Q | ESPERADO | STATUS");

                d = 1; @(posedge clk); #1;
                if (q_dff !== 1'b1) $fatal(1, "FAIL ciclo 1");
                $display("  1   | %b | %b |    1     | PASS", d, q_dff);

                d = 0; @(posedge clk); #1;
                if (q_dff !== 1'b0) $fatal(1, "FAIL ciclo 2");
                $display("  2   | %b | %b |    0     | PASS", d, q_dff);

                d = 1; @(posedge clk); #1;
                if (q_dff !== 1'b1) $fatal(1, "FAIL ciclo 3");
                $display("  3   | %b | %b |    1     | PASS", d, q_dff);
            end

            "BIT": begin
                $display("CICLO | IN LOAD | OUT | ESPERADO | STATUS");

                in = 1; load = 1; @(posedge clk); #1;
                if (out_bit !== 1'b1) $fatal(1, "FAIL ciclo 1");
                $display("  1   |  %b   %b  |  %b  |    1     | PASS", in, load, out_bit);

                in = 0; load = 0; @(posedge clk); #1;
                if (out_bit !== 1'b1) $fatal(1, "FAIL ciclo 2");
                $display("  2   |  %b   %b  |  %b  |    1     | PASS", in, load, out_bit);

                in = 0; load = 1; @(posedge clk); #1;
                if (out_bit !== 1'b0) $fatal(1, "FAIL ciclo 3");
                $display("  3   |  %b   %b  |  %b  |    0     | PASS", in, load, out_bit);
            end

            "REGISTER": begin
                $display("CICLO | IN16  LOAD | OUT16 | ESPERADO | STATUS");

                // Ciclo 1: carrega 17 (0x0011)
                in16 = 16'd17; load = 1'b1; @(posedge clk); #1;
                if (out_reg16 !== 16'd17) $fatal(1, "FAIL ciclo 1: OUT=%0d Esp=17", out_reg16);
                $display("  1   | %5d   %b  | %5d |    17    | PASS", in16, load, out_reg16);

                // Ciclo 2: muda entrada para 999, mas load=0 (deve manter 17)
                in16 = 16'd999; load = 1'b0; @(posedge clk); #1;
                if (out_reg16 !== 16'd17) $fatal(1, "FAIL ciclo 2: OUT=%0d Esp=17", out_reg16);
                $display("  2   | %5d   %b  | %5d |    17    | PASS", in16, load, out_reg16);

                // Ciclo 3: carrega 23 (0x0017)
                in16 = 16'd23; load = 1'b1; @(posedge clk); #1;
                if (out_reg16 !== 16'd23) $fatal(1, "FAIL ciclo 3: OUT=%0d Esp=23", out_reg16);
                $display("  3   | %5d   %b  | %5d |    23    | PASS", in16, load, out_reg16);

                // Ciclo 4: entrada 0 com load=0 (deve manter 23)
                in16 = 16'd0; load = 1'b0; @(posedge clk); #1;
                if (out_reg16 !== 16'd23) $fatal(1, "FAIL ciclo 4: OUT=%0d Esp=23", out_reg16);
                $display("  4   | %5d   %b  | %5d |    23    | PASS", in16, load, out_reg16);
            end

            default:
                $fatal(1, "Porta desconhecida: %s", porta);
        endcase

        $display("=========================================");
        $display("PASS: testes aprovados para %s", porta);
        $finish;
    end

endmodule

`default_nettype wire
