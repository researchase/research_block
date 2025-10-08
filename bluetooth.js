// Bluetooth Serial Communication using Web Bluetooth API
// Nordic UART Service UUID (commonly used for serial over BLE)
const NORDIC_UART_SERVICE = '6e400001-b5a3-f393-e0a9-e50e24dcca9e';
const NORDIC_UART_TX = '6e400002-b5a3-f393-e0a9-e50e24dcca9e'; // Write
const NORDIC_UART_RX = '6e400003-b5a3-f393-e0a9-e50e24dcca9e'; // Notify

export class BluetoothSerial {
    constructor() {
        this.device = null;
        this.server = null;
        this.service = null;
        this.txCharacteristic = null;
        this.rxCharacteristic = null;
        this.onData = null;
        this.isConnected = false;
        this.receiveBuffer = '';
    }

    // Check if Web Bluetooth is supported
    static isSupported() {
        return navigator.bluetooth !== undefined;
    }

    // Connect to ESP32 via Bluetooth
    async connect() {
        try {
            console.log('Requesting Bluetooth Device...');

            // Request device with Nordic UART Service
            this.device = await navigator.bluetooth.requestDevice({
                filters: [
                    { services: [NORDIC_UART_SERVICE] }
                ],
                optionalServices: [NORDIC_UART_SERVICE]
            });

            console.log('Connecting to GATT Server...');
            this.server = await this.device.gatt.connect();

            console.log('Getting UART Service...');
            this.service = await this.server.getPrimaryService(NORDIC_UART_SERVICE);

            console.log('Getting Characteristics...');
            this.txCharacteristic = await this.service.getCharacteristic(NORDIC_UART_TX);
            this.rxCharacteristic = await this.service.getCharacteristic(NORDIC_UART_RX);

            // Set up notification handler for receiving data
            await this.rxCharacteristic.startNotifications();
            this.rxCharacteristic.addEventListener('characteristicvaluechanged',
                this.handleNotification.bind(this));

            // Handle disconnection
            this.device.addEventListener('gattserverdisconnected',
                this.onDisconnected.bind(this));

            this.isConnected = true;
            console.log('Bluetooth Connected!');
            return true;

        } catch (error) {
            console.error('Bluetooth connection failed:', error);
            throw error;
        }
    }

    // Handle incoming data
    handleNotification(event) {
        const value = event.target.value;
        const decoder = new TextDecoder('utf-8');
        const text = decoder.decode(value);

        this.receiveBuffer += text;

        // Call data handler if set
        if (this.onData) {
            this.onData(text);
        }
    }

    // Send data via Bluetooth
    async sendData(data) {
        if (!this.isConnected || !this.txCharacteristic) {
            throw new Error('Bluetooth not connected');
        }

        try {
            const encoder = new TextEncoder();
            const dataArray = encoder.encode(data);

            // BLE has MTU limit (usually 20-512 bytes), send in chunks
            const chunkSize = 20;
            for (let i = 0; i < dataArray.length; i += chunkSize) {
                const chunk = dataArray.slice(i, Math.min(i + chunkSize, dataArray.length));
                await this.txCharacteristic.writeValue(chunk);
                // Small delay between chunks
                await new Promise(resolve => setTimeout(resolve, 10));
            }

            return true;
        } catch (error) {
            console.error('Bluetooth send error:', error);
            throw error;
        }
    }

    // Send code to ESP32 (MicroPython REPL mode)
    async uploadCode(code) {
        if (!this.isConnected) {
            throw new Error('Bluetooth not connected');
        }

        try {
            // Send Ctrl+C to interrupt any running program
            await this.sendData('\x03');
            await new Promise(resolve => setTimeout(resolve, 100));

            // Send Ctrl+A to enter raw REPL mode
            await this.sendData('\x01');
            await new Promise(resolve => setTimeout(resolve, 200));

            // Send the code
            await this.sendData(code);
            await new Promise(resolve => setTimeout(resolve, 100));

            // Send Ctrl+D to execute
            await this.sendData('\x04');

            console.log('Code uploaded via Bluetooth!');
            return true;

        } catch (error) {
            console.error('Bluetooth upload error:', error);
            throw error;
        }
    }

    // Save code to file on ESP32
    async saveToFile(code, filename = 'main.py') {
        if (!this.isConnected) {
            throw new Error('Bluetooth not connected');
        }

        try {
            // Interrupt any running program
            await this.sendData('\x03');
            await new Promise(resolve => setTimeout(resolve, 100));

            // Enter paste mode (Ctrl+E)
            await this.sendData('\x05');
            await new Promise(resolve => setTimeout(resolve, 200));

            // Write code to open file and write line by line
            await this.sendData(`f = open('${filename}', 'w')\n`);

            // Split code into lines and write each line
            const lines = code.split('\n');
            for (let i = 0; i < lines.length; i++) {
                const line = lines[i].replace(/\\/g, '\\\\').replace(/'/g, "\\'");
                if (i < lines.length - 1) {
                    await this.sendData(`f.write('${line}\\n')\n`);
                } else {
                    await this.sendData(`f.write('${line}')\n`);
                }
            }

            await this.sendData('f.close()\n');
            await this.sendData(`print('Saved ${filename}')\n`);
            await new Promise(resolve => setTimeout(resolve, 100));

            // Execute paste mode (Ctrl+D)
            await this.sendData('\x04');
            await new Promise(resolve => setTimeout(resolve, 500));

            console.log(`Code saved to ${filename} via Bluetooth!`);
            return true;

        } catch (error) {
            console.error('Bluetooth save error:', error);
            throw error;
        }
    }

    // Disconnect
    async disconnect() {
        if (this.device && this.device.gatt.connected) {
            await this.device.gatt.disconnect();
        }
        this.isConnected = false;
        console.log('Bluetooth Disconnected');
    }

    // Handle disconnection event
    onDisconnected() {
        this.isConnected = false;
        console.log('Bluetooth device disconnected');
    }

    // Get device name
    getDeviceName() {
        return this.device ? this.device.name : 'Not connected';
    }
}
