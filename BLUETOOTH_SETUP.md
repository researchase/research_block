# Bluetooth Setup Guide

## Overview

ResearchAce Visual Programmer now supports **wireless coding** via Bluetooth! Code from your phone, tablet, or computer without any cables.

## Requirements

### Browser Support
- ✅ Chrome/Edge on Android, Windows, macOS, ChromeOS
- ❌ Safari (iOS) - Apple doesn't support Web Bluetooth API
- ❌ Firefox - No Web Bluetooth support yet

### Hardware
- ESP32 with MicroPython firmware
- Bluetooth-enabled device (phone/tablet/computer)

## ESP32 Firmware Setup

You need to flash a special MicroPython firmware that includes Bluetooth UART service (Nordic UART).

### Step 1: Flash MicroPython with Bluetooth

Upload this code to your ESP32 to enable Bluetooth serial:

```python
from machine import Pin
import bluetooth
from micropython import const

_IRQ_CENTRAL_CONNECT = const(1)
_IRQ_CENTRAL_DISCONNECT = const(2)
_IRQ_GATTS_WRITE = const(3)

# Nordic UART Service UUID
_UART_UUID = bluetooth.UUID("6E400001-B5A3-F393-E0A9-E50E24DCCA9E")
_UART_TX = (
    bluetooth.UUID("6E400003-B5A3-F393-E0A9-E50E24DCCA9E"),
    bluetooth.FLAG_NOTIFY,
)
_UART_RX = (
    bluetooth.UUID("6E400002-B5A3-F393-E0A9-E50E24DCCA9E"),
    bluetooth.FLAG_WRITE,
)
_UART_SERVICE = (
    _UART_UUID,
    (_UART_TX, _UART_RX),
)

class BLEUART:
    def __init__(self, ble, name="ESP32"):
        self._ble = ble
        self._ble.active(True)
        self._ble.irq(self._irq)
        ((self._tx_handle, self._rx_handle),) = self._ble.gatts_register_services((_UART_SERVICE,))
        self._connections = set()
        self._payload = advertising_payload(name=name, services=[_UART_UUID])
        self._advertise()

    def _irq(self, event, data):
        if event == _IRQ_CENTRAL_CONNECT:
            conn_handle, _, _ = data
            self._connections.add(conn_handle)
            print("Connected")
        elif event == _IRQ_CENTRAL_DISCONNECT:
            conn_handle, _, _ = data
            if conn_handle in self._connections:
                self._connections.remove(conn_handle)
            self._advertise()
            print("Disconnected")
        elif event == _IRQ_GATTS_WRITE:
            conn_handle, value_handle = data
            if conn_handle in self._connections and value_handle == self._rx_handle:
                value = self._ble.gatts_read(self._rx_handle)
                # Execute received code
                try:
                    exec(value.decode())
                except Exception as e:
                    self.write(str(e))

    def write(self, data):
        for conn_handle in self._connections:
            self._ble.gatts_notify(conn_handle, self._tx_handle, data)

    def _advertise(self, interval_us=500000):
        self._ble.gap_advertise(interval_us, adv_data=self._payload)

def advertising_payload(limited_disc=False, br_edr=False, name=None, services=None):
    payload = bytearray()

    def _append(adv_type, value):
        nonlocal payload
        payload += bytes((len(value) + 1, adv_type)) + value

    _append(0x01, bytes((0x06 if limited_disc else 0x02,)))

    if name:
        _append(0x09, name.encode())

    if services:
        for uuid in services:
            b = bytes(uuid)
            _append(0x03 if len(b) == 2 else 0x07, b)

    return payload

# Start Bluetooth UART
ble = bluetooth.BLE()
uart = BLEUART(ble, name="ESP32-Code")

print("Bluetooth UART ready!")
print("Connect from ResearchAce Visual Programmer")
```

### Step 2: Save to boot.py

1. Connect ESP32 via USB
2. Click "📱 Bluetooth" button in ResearchAce
3. Select your ESP32 device
4. Upload the code above
5. Save it as `boot.py` so it runs on startup

### Step 3: Test Connection

1. Reset your ESP32
2. Open ResearchAce Visual Programmer
3. Click "📱 Bluetooth"
4. Select "ESP32-Code" from the list
5. You're connected wirelessly! 🎉

## Using Bluetooth

### Connecting

1. Click **"📱 Bluetooth"** button
2. Select your ESP32 from the device list
3. Wait for "Connected via Bluetooth!" message

### Uploading Code

1. Build your program with blocks
2. Click **"Run Now"** - Code executes immediately
3. Click **"Save to main.py"** - Code saved to ESP32 flash

### Features

✅ **Wireless Upload** - No cables needed
✅ **Mobile Support** - Code from Android phone/tablet
✅ **Serial Monitor** - View output via Bluetooth
✅ **Auto-Reconnect** - Reconnects after ESP32 reset

### Limitations

❌ **No File Manager** - Can't browse files (use USB for this)
❌ **Slower than USB** - BLE has ~20 bytes/packet limit
❌ **10-30m Range** - Bluetooth range limitation

## Troubleshooting

### "Web Bluetooth not supported"
- Use Chrome or Edge browser
- iOS doesn't support Web Bluetooth

### Can't find ESP32 device
- Make sure Bluetooth firmware is running
- Reset ESP32 and wait 5 seconds
- Move closer to ESP32 (within 5 meters)

### Connection drops
- Check battery/power supply
- Reduce distance to ESP32
- Restart Bluetooth firmware

### Code doesn't execute
- Check serial monitor for errors
- Verify MicroPython syntax
- Try USB connection to debug

## Advanced: Custom BLE Service

You can modify the firmware to add custom services:

```python
# Add custom characteristics for sensors/actuators
_SENSOR_UUID = bluetooth.UUID("...")
_SENSOR_VALUE = (
    bluetooth.UUID("..."),
    bluetooth.FLAG_READ | bluetooth.FLAG_NOTIFY,
)
```

## Performance Tips

1. **Keep code small** - BLE is slower than USB
2. **Use compression** - Minimize whitespace
3. **Batch updates** - Send multiple commands together
4. **Monitor signal** - Stay within 10m for best performance

## Mobile Development Workflow

1. Open ResearchAce on Android phone
2. Connect ESP32 via Bluetooth
3. Build programs with blocks
4. Test immediately - no computer needed!
5. Great for field testing and IoT projects

---

**Enjoy wireless ESP32 development!** 🚀📱
