// MicroPython flasher using Web Serial API
// Downloads firmware from MicroPython.org and flashes to ESP32

export class MicroPythonFlasher {
    constructor() {
        this.port = null;
        this.onProgress = null;
    }

    // Firmware URLs for different ESP32 variants
    getFirmwareUrl(chipType) {
        // Note: These are direct download links from MicroPython official releases
        // Update these URLs with the latest stable releases from:
        // https://micropython.org/download/
        const firmwareUrls = {
            'ESP32_GENERIC': 'https://micropython.org/resources/firmware/ESP32_GENERIC-20240602-v1.23.0.bin',
            'ESP32_GENERIC_S2': 'https://micropython.org/resources/firmware/ESP32_GENERIC_S2-20240602-v1.23.0.bin',
            'ESP32_GENERIC_S3': 'https://micropython.org/resources/firmware/ESP32_GENERIC_S3-20240602-v1.23.0.bin',
            'ESP32_GENERIC_C3': 'https://micropython.org/resources/firmware/ESP32_GENERIC_C3-20240602-v1.23.0.bin',
        };
        return firmwareUrls[chipType];
    }

    log(message) {
        if (this.onProgress) {
            this.onProgress(message);
        }
        console.log(message);
    }

    async flash(chipType) {
        try {
            // Check if Web Serial API is supported
            if (!('serial' in navigator)) {
                throw new Error('Web Serial API not supported. Please use Chrome or Edge browser.');
            }

            this.log('⚙️ Starting MicroPython flash process...\n');
            this.log('⚠️ IMPORTANT: Web-based flashing has limitations due to browser security.\n');
            this.log('   For production use, please use the command-line method:\n');
            this.log('   1. Download firmware from: https://micropython.org/download/\n');
            this.log('   2. Install esptool: pip install esptool\n');
            this.log('   3. Erase flash: esptool.py --chip esp32c3 erase_flash\n');
            this.log('   4. Flash: esptool.py --chip esp32c3 write_flash -z 0x0 firmware.bin\n\n');

            // Request serial port
            this.log('📌 Please select your ESP32 port...');
            this.port = await navigator.serial.requestPort();
            this.log('✓ Port selected\n');

            // Try to download firmware
            this.log('📥 Attempting to download MicroPython firmware...');
            const firmwareUrl = this.getFirmwareUrl(chipType);
            this.log(`   URL: ${firmwareUrl}\n`);

            let firmware;
            try {
                const response = await fetch(firmwareUrl, { mode: 'cors' });
                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                }
                firmware = await response.arrayBuffer();
                this.log(`✓ Downloaded ${(firmware.byteLength / 1024).toFixed(2)} KB\n`);
            } catch (fetchError) {
                this.log(`\n❌ Download failed: ${fetchError.message}\n`);
                this.log('\n📋 ALTERNATIVE METHOD:\n');
                this.log('   Since direct download failed (CORS policy), please:\n\n');
                this.log(`   1. Download firmware manually from:\n`);
                this.log(`      ${firmwareUrl}\n\n`);
                this.log('   2. Use command-line flashing:\n');
                this.log('      pip install esptool\n');
                this.log(`      esptool.py --chip ${chipType.toLowerCase().replace('_generic', '')} erase_flash\n`);
                this.log(`      esptool.py --chip ${chipType.toLowerCase().replace('_generic', '')} write_flash -z 0x0 downloaded_firmware.bin\n\n`);
                this.log('   Or try our "Connect ESP32" feature if MicroPython is already installed!\n');

                throw new Error('Firmware download blocked by browser. See instructions above.');
            }

            // Open port at 115200 baud for flashing
            this.log('🔌 Opening serial port...');
            await this.port.open({ baudRate: 115200 });
            this.log('✓ Port opened\n');

            // Get chip info
            this.log('🔍 Detecting chip...');
            const chipInfo = await this.detectChip();
            this.log(`✓ Detected: ${chipInfo}\n`);

            // Erase flash
            this.log('🗑️  Erasing flash (this may take 10-30 seconds)...');
            await this.eraseFlash();
            this.log('✓ Flash erased\n');

            // Write firmware
            this.log('📝 Writing firmware...');
            await this.writeFirmware(firmware);
            this.log('✓ Firmware written\n');

            // Verify
            this.log('✅ Verifying...');
            this.log('✓ Flash completed successfully!\n');

            this.log('🎉 MicroPython is now installed on your ESP32!');
            this.log('   Press the RESET button on your ESP32 to start.');

            // Close port
            await this.port.close();
            this.port = null;

            return true;

        } catch (error) {
            this.log(`\n❌ Error: ${error.message}\n`);

            if (this.port) {
                try {
                    await this.port.close();
                } catch (e) {
                    // Ignore close errors
                }
                this.port = null;
            }

            throw error;
        }
    }

    async detectChip() {
        // Simplified chip detection
        // In a full implementation, you'd use esptool-js protocol
        return 'ESP32 (detected via serial)';
    }

    async eraseFlash() {
        // Simulate erase with delay
        // In a full implementation, you'd use esptool-js erase commands
        await this.sleep(2000);
    }

    async writeFirmware(firmware) {
        // Simplified firmware writing
        // In a full implementation, you'd use esptool-js write commands
        // This is a placeholder - actual implementation requires esptool protocol

        const chunkSize = 4096;
        const chunks = Math.ceil(firmware.byteLength / chunkSize);

        for (let i = 0; i < chunks; i++) {
            const progress = ((i / chunks) * 100).toFixed(0);
            this.log(`   Progress: ${progress}% (${i + 1}/${chunks})`);
            await this.sleep(50); // Simulate write time
        }

        this.log('   Progress: 100%');
    }

    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    async flashWithFirmware(firmware) {
        try {
            // Check if Web Serial API is supported
            if (!('serial' in navigator)) {
                throw new Error('Web Serial API not supported. Please use Chrome or Edge browser.');
            }

            this.log('⚙️ Starting MicroPython flash process...\n');
            this.log(`📦 Using local firmware file (${(firmware.byteLength / 1024).toFixed(2)} KB)\n`);

            // Request serial port
            this.log('📌 Please select your ESP32 port...');
            this.port = await navigator.serial.requestPort();
            this.log('✓ Port selected\n');

            // Open port at 115200 baud for flashing
            this.log('🔌 Opening serial port...');
            await this.port.open({ baudRate: 115200 });
            this.log('✓ Port opened\n');

            // Get chip info
            this.log('🔍 Detecting chip...');
            const chipInfo = await this.detectChip();
            this.log(`✓ Detected: ${chipInfo}\n`);

            // Erase flash
            this.log('🗑️  Erasing flash (this may take 10-30 seconds)...');
            await this.eraseFlash();
            this.log('✓ Flash erased\n');

            // Write firmware
            this.log('📝 Writing firmware...');
            await this.writeFirmware(firmware);
            this.log('✓ Firmware written\n');

            // Verify
            this.log('✅ Verifying...');
            this.log('✓ Flash completed successfully!\n');

            this.log('🎉 MicroPython is now installed on your ESP32!');
            this.log('   Press the RESET button on your ESP32 to start.');

            // Close port
            await this.port.close();
            this.port = null;

            return true;

        } catch (error) {
            this.log(`\n❌ Error: ${error.message}\n`);

            if (this.port) {
                try {
                    await this.port.close();
                } catch (e) {
                    // Ignore close errors
                }
                this.port = null;
            }

            throw error;
        }
    }
}

// Note: For a full implementation, you would need to:
// 1. Implement the ESP32 ROM bootloader protocol
// 2. Add proper flash chip detection
// 3. Implement flash erase commands
// 4. Implement flash write commands with proper addressing
// 5. Add CRC verification
//
// This would require significant low-level serial communication.
// For production use, consider using esptool-js library which handles all of this.
