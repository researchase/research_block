# ESP32 Blockly Programmer

A visual programming environment for ESP32 microcontrollers using Blockly. Drag and drop blocks to create programs and upload them directly to your ESP32 via USB.

## Features

- **Visual Programming**: Drag-and-drop Blockly interface
- **AI Buddy Assistant**: Anthropic Claude-powered chat assistant to help find blocks and answer questions
- **Dual Language Support**: Generate MicroPython or Arduino C++ code
- **Direct Upload**: Upload code to ESP32 via Web Serial API
- **Real-time Preview**: See generated code as you build
- **Serial Monitor**: Monitor ESP32 output in real-time
- **3D Electronics Layout**: View and animate wiring diagrams with Three.js
- **Custom ESP32 Blocks**: GPIO control, timing, serial communication, and more

## Prerequisites

- **Browser**: Chrome or Edge (Web Serial API support required)
- **ESP32**: Any ESP32 board with USB connection
- **MicroPython**: Flash MicroPython firmware to your ESP32 first (for Python mode)
- **Anthropic API Key** (optional): For AI Buddy assistant features

## Installation

1. Clone or download this repository
2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```

4. **Important for AI Buddy**: In a separate terminal, start the API proxy server:
   ```bash
   npm run dev:proxy
   ```

   Or run both together:
   ```bash
   npm run dev:all
   ```

5. Open your browser to the URL shown (typically `http://localhost:5173`)

## Setting Up AI Buddy (Optional)

AI Buddy is an intelligent assistant powered by Anthropic's Claude that can help you find blocks, explain concepts, and answer programming questions.

### Getting an API Key

1. Visit [Anthropic Console](https://console.anthropic.com/)
2. Sign up or log in to your account
3. Navigate to API Keys section
4. Create a new API key

### Configuring AI Buddy

1. Make sure the API proxy server is running (`npm run dev:proxy` or `npm run dev:all`)
2. Open the application in your browser
3. Click on the "AI Buddy" tab
4. Click "Configure API Key" button
5. Enter your Anthropic API key (starts with `sk-ant-`)
6. Click "Save"

Your API key is stored securely in your browser's local storage and sent only to the local proxy server (http://localhost:3001), which then forwards requests to Anthropic's API. This avoids CORS issues while keeping your key secure.

### Using AI Buddy

Once configured, you can:
- Ask questions like "How do I blink an LED?"
- Request blocks: "Show me the forever loop block"
- Get help with concepts: "What is PWM?"
- Debug issues: "Why isn't my button working?"

AI Buddy automatically opens relevant block categories when discussing specific blocks.

## Flashing MicroPython to ESP32

Before you can upload Python code, you need MicroPython on your ESP32:

1. Download MicroPython firmware from https://micropython.org/download/esp32/
2. Install esptool:
   ```bash
   pip install esptool
   ```

3. Erase flash:
   ```bash
   esptool.py --chip esp32 --port /dev/ttyUSB0 erase_flash
   ```

4. Flash MicroPython:
   ```bash
   esptool.py --chip esp32 --port /dev/ttyUSB0 write_flash -z 0x1000 esp32-*.bin
   ```

Replace `/dev/ttyUSB0` with your ESP32's port (COM3 on Windows, /dev/cu.usbserial-* on macOS).

## Usage

### 1. Connect to ESP32

1. Click the "Connect ESP32" button
2. Select your ESP32's serial port from the browser dialog
3. Wait for connection confirmation

### 2. Build Your Program

1. Drag blocks from the toolbox on the left
2. Arrange them in the workspace
3. See the generated code update in real-time

### 3. Upload Code

1. Select language (MicroPython or Arduino C++)
2. Click "Upload Code" button
3. For MicroPython: Code uploads directly via REPL
4. For Arduino: Currently requires external tools (see below)

### 4. Monitor Output

- Serial output appears in the console at the bottom
- Use "Clear" button to clear the console

## Available Blocks

### ESP32 GPIO
- **Set Pin Mode**: Configure pins as INPUT, OUTPUT, or INPUT_PULLUP
- **Digital Write**: Set pin HIGH or LOW
- **Digital Read**: Read digital pin state
- **Analog Read**: Read analog value (0-4095)

### Timing
- **Delay**: Pause execution in milliseconds
- **Delay Microseconds**: Precise microsecond delays

### Serial
- **Serial Begin**: Initialize serial communication
- **Serial Print**: Print without newline
- **Serial Println**: Print with newline

### Standard Blocks
- Logic, loops, math, variables (from Blockly library)

## Example: Blink LED

1. Add "set pin 2 to OUTPUT" block
2. Add "forever" loop
3. Inside loop:
   - Digital write pin 2 to HIGH
   - Delay 1000 ms
   - Digital write pin 2 to LOW
   - Delay 1000 ms

Generated MicroPython code:
```python
from machine import Pin
import time

pin2 = Pin(2, Pin.OUT)
while True:
    pin2.value(1)
    time.sleep_ms(1000)
    pin2.value(0)
    time.sleep_ms(1000)
```

## Arduino Upload (Advanced)

Arduino code generation is supported, but upload requires:

### Option 1: Manual Upload
1. Copy generated code
2. Paste into Arduino IDE
3. Compile and upload normally

### Option 2: Arduino CLI (Future Enhancement)
Integration with Arduino CLI for direct upload is planned.

## Web Serial API Limitations

- **Browser Support**: Chrome 89+, Edge 89+ only
- **HTTPS Required**: For production deployment, use HTTPS
- **Permissions**: Browser will ask for serial port access

## Project Structure

```
esp32-blockly-programmer/
├── index.html              # Main HTML file
├── main.js                 # Application entry point
├── style.css               # Styling
├── serial.js               # Web Serial API wrapper
├── blocks/
│   └── esp32_blocks.js     # Custom ESP32 Blockly blocks
├── generators/
│   ├── python_generator.js # MicroPython code generator
│   └── arduino_generator.js# Arduino code generator
└── package.json
```

## Troubleshooting

### "Web Serial API not supported"
- Use Chrome or Edge browser
- Update to latest browser version

### Connection fails
- Check USB cable
- Verify correct port selected
- Ensure no other program is using the serial port
- Press ESP32 reset button and try again

### MicroPython upload fails
- Verify MicroPython is installed on ESP32
- Try resetting ESP32
- Check serial monitor for error messages

### Code doesn't run
- For MicroPython: Code runs immediately after upload
- For persistent execution: Save to `main.py` (modify serial.js)
- Check for syntax errors in generated code

## Development

Build for production:
```bash
npm run build
```

Preview production build:
```bash
npm run preview
```

## Future Enhancements

- [ ] PWM support blocks
- [ ] WiFi/Bluetooth blocks
- [ ] Sensor library blocks (DHT, ultrasonic, etc.)
- [ ] Arduino CLI integration for direct upload
- [ ] Save/load projects
- [ ] Export code to file
- [ ] More example projects
- [ ] I2C/SPI communication blocks
- [ ] Interrupt handling

## Contributing

Contributions are welcome! To add new blocks:

1. Define block in `blocks/esp32_blocks.js`
2. Add code generator in both `generators/python_generator.js` and `generators/arduino_generator.js`
3. Add to toolbox in `index.html`

## License

MIT License

## Resources

- [Blockly Documentation](https://developers.google.com/blockly)
- [Web Serial API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Serial_API)
- [MicroPython ESP32 Guide](https://docs.micropython.org/en/latest/esp32/quickref.html)
- [ESP32 Arduino Core](https://github.com/espressif/arduino-esp32)
