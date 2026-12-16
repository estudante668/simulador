BUILD_DIR := build
GATES := not and or nand nor xor xnor
ROUTING := mux dmux

GATE_BINS := $(patsubst %,$(BUILD_DIR)/%.vvp,$(GATES))
ROUTING_BINS := $(patsubst %,$(BUILD_DIR)/%.vvp,$(ROUTING))

.PHONY: all build test run clean

all: build

build: $(GATE_BINS) $(ROUTING_BINS)

$(BUILD_DIR)/%.vvp: rtl/gates/%.v tb/gates/%_tb.v
	@mkdir -p $(BUILD_DIR)
	iverilog -o $@ $^

$(BUILD_DIR)/%.vvp: rtl/routing/%.v tb/routing/%_tb.v
	@mkdir -p $(BUILD_DIR)
	iverilog -o $@ $^

test: build
	@echo "NOT  (~1)              = $$(vvp $(BUILD_DIR)/not.vvp  +a=1)"
	@echo "AND  (1 & 1)           = $$(vvp $(BUILD_DIR)/and.vvp  +a=1 +b=1)"
	@echo "OR   (0 | 1)           = $$(vvp $(BUILD_DIR)/or.vvp   +a=0 +b=1)"
	@echo "NAND (~(1&1))          = $$(vvp $(BUILD_DIR)/nand.vvp +a=1 +b=1)"
	@echo "NOR  (~(0|0))          = $$(vvp $(BUILD_DIR)/nor.vvp  +a=0 +b=0)"
	@echo "XOR  (1 ^ 1)           = $$(vvp $(BUILD_DIR)/xor.vvp  +a=1 +b=1)"
	@echo "XNOR (~(1^1))          = $$(vvp $(BUILD_DIR)/xnor.vvp +a=1 +b=1)"
	@echo "MUX  (a=1 b=0 sel=0)   = $$(vvp $(BUILD_DIR)/mux.vvp  +a=1 +b=0 +sel=0)"
	@echo "MUX  (a=1 b=0 sel=1)   = $$(vvp $(BUILD_DIR)/mux.vvp  +a=1 +b=0 +sel=1)"
	@echo "DMUX (in=1 sel=0 -> ab)= $$(vvp $(BUILD_DIR)/dmux.vvp +in=1 +sel=0)"
	@echo "DMUX (in=1 sel=1 -> ab)= $$(vvp $(BUILD_DIR)/dmux.vvp +in=1 +sel=1)"

run: build
	uvicorn backend.app.main:app --host 0.0.0.0 --port 7860 --reload

clean:
	rm -f $(BUILD_DIR)/*.vvp $(BUILD_DIR)/*.vcd
