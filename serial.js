// Web Serial API wrapper for ESP32 communication
export class ESP32Serial {
    constructor() {
        this.port = null;
        this.reader = null;
        this.writer = null;
        this.onData = null;
    }

    async connect() {
        try {
            // Check if Web Serial API is supported
            if (!('serial' in navigator)) {
                alert('Web Serial API not supported. Please use Chrome or Edge browser.');
                return false;
            }

            // Request a port
            this.port = await navigator.serial.requestPort();

            // Open the port
            await this.port.open({ baudRate: 115200 });

            // Set up the writer
            const textEncoder = new TextEncoderStream();
            const writableStreamClosed = textEncoder.readable.pipeTo(this.port.writable);
            this.writer = textEncoder.writable.getWriter();

            // Set up the reader
            const textDecoder = new TextDecoderStream();
            const readableStreamClosed = this.port.readable.pipeTo(textDecoder.writable);
            this.reader = textDecoder.readable.getReader();

            // Start reading data
            this.readLoop();

            return true;
        } catch (error) {
            console.error('Error connecting to ESP32:', error);
            alert('Failed to connect: ' + error.message);
            return false;
        }
    }

    async disconnect() {
        if (this.reader) {
            await this.reader.cancel();
            this.reader = null;
        }

        if (this.writer) {
            await this.writer.close();
            this.writer = null;
        }

        if (this.port) {
            await this.port.close();
            this.port = null;
        }
    }

    async readLoop() {
        try {
            while (true) {
                const { value, done } = await this.reader.read();
                if (done) {
                    break;
                }
                if (this.onData && value) {
                    this.onData(value);
                }
            }
        } catch (error) {
            console.error('Read error:', error);
        }
    }

    async write(data) {
        if (!this.writer) {
            throw new Error('Not connected to ESP32');
        }
        await this.writer.write(data);
    }

    async uploadCode(code, language, saveToFile = false) {
        if (!this.port) {
            throw new Error('Not connected to ESP32');
        }

        if (language === 'python') {
            if (saveToFile) {
                // Save to main.py for persistent execution
                await this.saveToMainPy(code);
            } else {
                // Execute immediately via REPL
                await this.uploadMicroPython(code);
            }
        } else {
            // For Arduino, we would need esptool.js or similar
            // This is a placeholder - actual implementation would require compilation
            throw new Error('Arduino upload requires additional tools. Please use Arduino IDE or PlatformIO for now.');
        }
    }

    async uploadMicroPython(code) {
        try {
            // Interrupt any running program first
            await this.write('\x03');
            await this.sleep(100);

            // Enter raw REPL mode (Ctrl+A)
            await this.write('\x01');
            await this.sleep(300);

            // Send code followed by Ctrl+D to execute
            await this.write(code.replace(/\r\n/g, '\n') + '\n');
            await this.sleep(100);

            // Execute (Ctrl+D)
            await this.write('\x04');

            // Wait longer for code to execute and output to come back
            await this.sleep(1000);

            // Exit raw REPL mode (Ctrl+B)
            await this.write('\x02');
            await this.sleep(200);

        } catch (error) {
            throw new Error('Failed to upload code: ' + error.message);
        }
    }

    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    // Save code to main.py file (runs on boot)
    async saveToMainPy(code) {
        return await this.saveToFile(code, 'main.py');
    }

    // Save code to any file on ESP32
    async saveToFile(code, filename) {
        try {
            // Interrupt any running program
            await this.write('\x03');
            await this.sleep(100);

            // Enter paste mode (Ctrl+E) which handles multi-line code better
            await this.write('\x05');
            await this.sleep(200);

            // Write code to open file and write line by line
            await this.write(`f = open('${filename}', 'w')\n`);

            // Split code into lines and write each line
            const lines = code.split('\n');
            for (let i = 0; i < lines.length; i++) {
                const line = lines[i].replace(/\\/g, '\\\\').replace(/'/g, "\\'");
                if (i < lines.length - 1) {
                    // Add newline for all but last line
                    await this.write(`f.write('${line}\\n')\n`);
                } else {
                    // Last line might not need newline
                    await this.write(`f.write('${line}')\n`);
                }
            }

            await this.write('f.close()\n');
            await this.sleep(100);

            // Execute paste mode (Ctrl+D)
            await this.write('\x04');
            await this.sleep(500);

            return true;
        } catch (error) {
            throw new Error(`Failed to save to ${filename}: ` + error.message);
        }
    }

    // List files on ESP32
    async listFiles() {
        try {
            // Interrupt any running program
            await this.write('\x03');
            await this.sleep(100);

            // Enter paste mode
            await this.write('\x05');
            await this.sleep(100);

            const listCode = `import os
for f in os.listdir():
    try:
        size = os.stat(f)[6]
        print(f'{f} ({size} bytes)')
    except:
        print(f'{f} (directory)')
`;

            await this.write(listCode);
            await this.sleep(100);

            // Execute (Ctrl+D)
            await this.write('\x04');
            await this.sleep(500);

            return true;
        } catch (error) {
            throw new Error('Failed to list files: ' + error.message);
        }
    }

    // Delete a file from ESP32
    async deleteFile(filename) {
        try {
            // Interrupt any running program
            await this.write('\x03');
            await this.sleep(100);

            // Enter raw REPL mode
            await this.write('\x01');
            await this.sleep(200);

            const deleteCode = `import os\ntry:\n    os.remove('${filename}')\n    print('Deleted ${filename}')\nexcept:\n    print('Error deleting ${filename}')\n`;

            await this.write(deleteCode);
            await this.sleep(100);

            // Execute (Ctrl+D)
            await this.write('\x04');
            await this.sleep(500);

            // Return to normal REPL
            await this.write('\x02');
            await this.sleep(100);

            return true;
        } catch (error) {
            throw new Error('Failed to delete file: ' + error.message);
        }
    }

    // Read a file from ESP32
    async readFile(filename) {
        try {
            // Interrupt any running program
            await this.write('\x03');
            await this.sleep(100);

            // Enter paste mode
            await this.write('\x05');
            await this.sleep(100);

            const readCode = `try:
    with open('${filename}', 'r') as f:
        print(f.read())
except:
    print('Error reading ${filename}')
`;

            await this.write(readCode);
            await this.sleep(100);

            // Execute (Ctrl+D)
            await this.write('\x04');
            await this.sleep(500);

            return true;
        } catch (error) {
            throw new Error('Failed to read file: ' + error.message);
        }
    }

    // Send Ctrl+C to interrupt running program
    async interrupt() {
        if (!this.writer) {
            throw new Error('Not connected to ESP32');
        }
        // Send multiple interrupts to ensure it works
        await this.write('\x03');
        await this.sleep(100);
        await this.write('\x03');
        await this.sleep(100);
    }

    // Soft reset the ESP32
    async reset() {
        if (!this.writer) {
            throw new Error('Not connected to ESP32');
        }
        // Ctrl+D in normal REPL mode does soft reset
        await this.write('\x04');
        await this.sleep(500);
    }

    // Send data directly to ESP32 (for user input)
    async sendData(data) {
        if (!this.writer) {
            throw new Error('Not connected to ESP32');
        }
        await this.write(data);
    }
}
