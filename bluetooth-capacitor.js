// Capacitor Bluetooth LE wrapper for iOS compatibility
import { BleClient } from '@capacitor-community/bluetooth-le';

// Nordic UART Service UUIDs
const NORDIC_UART_SERVICE = '6e400001-b5a3-f393-e0a9-e50e24dcca9e';
const NORDIC_UART_TX = '6e400002-b5a3-f393-e0a9-e50e24dcca9e'; // Write
const NORDIC_UART_RX = '6e400003-b5a3-f393-e0a9-e50e24dcca9e'; // Notify

export class BluetoothCapacitor {
    constructor() {
        this.device = null;
        this.deviceId = null;
        this.onData = null;
        this.isConnected = false;
        this.receiveBuffer = '';
    }

    // Check if Bluetooth is available (always true on iOS via Capacitor)
    static async isSupported() {
        try {
            await BleClient.initialize();
            return true;
        } catch (error) {
            console.error('Bluetooth initialization failed:', error);
            return false;
        }
    }

    // Connect to ESP32 via Bluetooth
    async connect() {
        try {
            console.log('Initializing Bluetooth...');
            await BleClient.initialize();

            console.log('Requesting Bluetooth Device...');

            // Request device with Nordic UART Service
            this.device = await BleClient.requestDevice({
                services: [NORDIC_UART_SERVICE],
                optionalServices: [NORDIC_UART_SERVICE]
            });

            this.deviceId = this.device.deviceId;

            console.log('Connecting to device...');
            await BleClient.connect(this.deviceId, (deviceId) => {
                console.log('Disconnected from device:', deviceId);
                this.onDisconnected();
            });

            console.log('Starting notifications...');
            await BleClient.startNotifications(
                this.deviceId,
                NORDIC_UART_SERVICE,
                NORDIC_UART_RX,
                (value) => {
                    this.handleNotification(value);
                }
            );

            this.isConnected = true;
            console.log('Bluetooth Connected!');
            return true;

        } catch (error) {
            console.error('Bluetooth connection failed:', error);
            throw error;
        }
    }

    // Handle incoming data
    handleNotification(value) {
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
        if (!this.isConnected || !this.deviceId) {
            throw new Error('Bluetooth not connected');
        }

        try {
            const encoder = new TextEncoder();
            const dataArray = encoder.encode(data);

            // BLE has MTU limit (usually 20-512 bytes), send in chunks
            const chunkSize = 20;
            for (let i = 0; i < dataArray.length; i += chunkSize) {
                const chunk = dataArray.slice(i, Math.min(i + chunkSize, dataArray.length));

                await BleClient.write(
                    this.deviceId,
                    NORDIC_UART_SERVICE,
                    NORDIC_UART_TX,
                    new DataView(chunk.buffer)
                );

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

    // Save code to main.py on ESP32
    async saveToFile(code, filename = 'main.py') {
        if (!this.isConnected) {
            throw new Error('Bluetooth not connected');
        }

        try {
            // Enter raw REPL mode
            await this.sendData('\x03');
            await new Promise(resolve => setTimeout(resolve, 100));
            await this.sendData('\x01');
            await new Promise(resolve => setTimeout(resolve, 200));

            // Write file using MicroPython
            const writeCommand = `
f = open('${filename}', 'w')
f.write('''${code.replace(/'/g, "\\'")}''')
f.close()
print('File saved: ${filename}')
`;
            await this.sendData(writeCommand);
            await new Promise(resolve => setTimeout(resolve, 100));

            // Execute
            await this.sendData('\x04');

            console.log(`Code saved to ${filename} via Bluetooth!`);
            return true;

        } catch (error) {
            console.error('Bluetooth save error:', error);
            throw error;
        }
    }

    // Disconnect
    async disconnect() {
        if (this.deviceId) {
            try {
                await BleClient.disconnect(this.deviceId);
            } catch (error) {
                console.error('Disconnect error:', error);
            }
        }
        this.isConnected = false;
        console.log('Bluetooth Disconnected');
    }

    // Handle disconnection event
    onDisconnected() {
        this.isConnected = false;
        this.deviceId = null;
        console.log('Bluetooth device disconnected');
    }

    // Get device name
    getDeviceName() {
        return this.device ? this.device.name || 'ESP32' : 'Not connected';
    }
}
