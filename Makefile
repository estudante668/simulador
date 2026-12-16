BUILD_DIR := build

.PHONY: all build test run clean

all: build

build:
	@mkdir -p $(BUILD_DIR)
	iverilog -o $(BUILD_DIR)/and.vvp rtl/gates/and.v tb/gates/and_tb.v

test: build
	vvp $(BUILD_DIR)/and.vvp +a=1 +b=1

run: build
	uvicorn backend.app.main:app --host 0.0.0.0 --port 7860 --reload

clean:
	rm -f $(BUILD_DIR)/*.vvp $(BUILD_DIR)/*.vcd
