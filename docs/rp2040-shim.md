# RP2040 Shim GPIO reference

[Silicognition’s pinout](https://silicognition.com/Products/rp2040-shim/#pinout-diagram) distinguishes Feather labels from raw GPIO numbers. The following mappings come from the [Arduino-Pico Shim definitions](https://github.com/earlephilhower/arduino-pico/blob/master/variants/silicognition_rp2040_shim/pins_arduino.h). Values correspond in order within each row.

| Board labels | RP2040 GPIO numbers |
| --- | --- |
| A0, A1, A2, A3 | 29, 28, 27, 26 |
| D4, D5, D6, D9 | 6, 18, 19, 20 |
| D10, D11, D12, D13 | 21, 15, 14, 22 |
| D24, D25 | 24, 25 |
| RX (D0), TX (D1) | 1, 0 |
| SDA, SCL | 16, 17 |
| SCK, MOSI, MISO, SS (D10) | 10, 11, 12, 21 |

The PoE-FeatherWing example uses D10 for Ethernet chip select (GPIO 21). IOT Warehouse maintains these assignments in its [hardware profiles](../src/data/profiles.ts).
