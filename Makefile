PYTHON := $(if $(wildcard .venv/bin/python3),.venv/bin/python3,python3)
UVICORN := $(if $(wildcard .venv/bin/uvicorn),.venv/bin/uvicorn,uvicorn)
BUILD_DIR := build
SYNTH_DIR := $(BUILD_DIR)/synth
GATES := not and or nand nor xor xnor not16 and16 or16 or8way
ROUTING := mux dmux mux16 mux4way16 mux8way16 dmux4way dmux8way
ARITHMETIC := half_adder full_adder add16 inc16 alu
SEQUENTIAL := dff bit_reg

GATE_BINS := $(patsubst %,$(BUILD_DIR)/%.vvp,$(GATES))
ROUTING_BINS := $(patsubst %,$(BUILD_DIR)/%.vvp,$(ROUTING))
ARITH_BINS := $(patsubst %,$(BUILD_DIR)/%.vvp,$(ARITHMETIC))
SEQ_BINS := $(patsubst %,$(BUILD_DIR)/%.vvp,$(SEQUENTIAL))

ALL_RTL := rtl/gates/*.v rtl/routing/*.v rtl/arithmetic/*.v rtl/sequential/*.v
TOP ?= alu
CIRCUIT ?= alu
ARGS ?= +x=56 +y=10 +f=1

.PHONY: all build test run synth wave clean

all: build

build: $(GATE_BINS) $(ROUTING_BINS) $(ARITH_BINS) $(SEQ_BINS)

$(BUILD_DIR)/%.vvp: rtl/gates/%.v tb/gates/%_tb.v
	@mkdir -p $(BUILD_DIR)
	iverilog -o $@ $^

$(BUILD_DIR)/%.vvp: rtl/routing/%.v tb/routing/%_tb.v
	@mkdir -p $(BUILD_DIR)
	iverilog -o $@ $^

$(BUILD_DIR)/mux4way16.vvp: rtl/routing/mux4way16.v rtl/routing/mux16.v tb/routing/mux4way16_tb.v
	@mkdir -p $(BUILD_DIR)
	iverilog -o $@ $^

$(BUILD_DIR)/mux8way16.vvp: rtl/routing/mux8way16.v rtl/routing/mux4way16.v rtl/routing/mux16.v tb/routing/mux8way16_tb.v
	@mkdir -p $(BUILD_DIR)
	iverilog -o $@ $^

$(BUILD_DIR)/dmux8way.vvp: rtl/routing/dmux8way.v rtl/routing/dmux4way.v tb/routing/dmux8way_tb.v
	@mkdir -p $(BUILD_DIR)
	iverilog -o $@ $^

$(BUILD_DIR)/half_adder.vvp: rtl/arithmetic/half_adder.v tb/arithmetic/half_adder_tb.v
	@mkdir -p $(BUILD_DIR)
	iverilog -o $@ $^

$(BUILD_DIR)/full_adder.vvp: rtl/arithmetic/full_adder.v rtl/arithmetic/half_adder.v tb/arithmetic/full_adder_tb.v
	@mkdir -p $(BUILD_DIR)
	iverilog -o $@ $^

$(BUILD_DIR)/add16.vvp: rtl/arithmetic/add16.v rtl/arithmetic/full_adder.v rtl/arithmetic/half_adder.v tb/arithmetic/add16_tb.v
	@mkdir -p $(BUILD_DIR)
	iverilog -o $@ $^

$(BUILD_DIR)/inc16.vvp: rtl/arithmetic/inc16.v rtl/arithmetic/add16.v rtl/arithmetic/full_adder.v rtl/arithmetic/half_adder.v tb/arithmetic/inc16_tb.v
	@mkdir -p $(BUILD_DIR)
	iverilog -o $@ $^

$(BUILD_DIR)/alu.vvp: rtl/arithmetic/alu.v rtl/arithmetic/add16.v rtl/arithmetic/full_adder.v rtl/arithmetic/half_adder.v rtl/gates/and16.v rtl/gates/not16.v rtl/routing/mux16.v tb/arithmetic/alu_tb.v
	@mkdir -p $(BUILD_DIR)
	iverilog -o $@ $^

$(BUILD_DIR)/dff.vvp: rtl/sequential/dff.v tb/sequential/dff_tb.v
	@mkdir -p $(BUILD_DIR)
	iverilog -o $@ $^

$(BUILD_DIR)/bit_reg.vvp: rtl/sequential/bit_reg.v rtl/sequential/dff.v rtl/routing/mux.v tb/sequential/bit_reg_tb.v
	@mkdir -p $(BUILD_DIR)
	iverilog -o $@ $^

test: build
	@PYTHONPATH=. $(PYTHON) tests/test_1bit.py
	@PYTHONPATH=. $(PYTHON) tests/test_bus16.py
	@PYTHONPATH=. $(PYTHON) tests/test_arith16.py

wave: build
	@vvp $(BUILD_DIR)/$(CIRCUIT).vvp $(ARGS) +vcd=$(BUILD_DIR)/$(CIRCUIT).vcd
	@echo "VCD gerado em: $(BUILD_DIR)/$(CIRCUIT).vcd"
	@command -v gtkwave >/dev/null 2>&1 && echo "Abra com: gtkwave $(BUILD_DIR)/$(CIRCUIT).vcd" || echo "Instale GTKWave: sudo zypper install gtkwave"

synth:
	@mkdir -p $(SYNTH_DIR)
	@command -v yosys >/dev/null 2>&1 || { echo "Yosys não instalado. Instale com: sudo zypper install yosys"; exit 1; }
	yosys -q -p "read_verilog $(ALL_RTL); synth -top $(TOP); stat; write_json $(SYNTH_DIR)/$(TOP).json"
	@echo "Netlist sintetizada em: $(SYNTH_DIR)/$(TOP).json"

run: build
	$(UVICORN) backend.app.main:app --host 0.0.0.0 --port 7860 --reload

clean:
	rm -rf $(BUILD_DIR)/*.vvp $(BUILD_DIR)/*.vcd $(SYNTH_DIR)
