import * as Blockly from 'blockly';
import './blocks/esp32_blocks.js';
import './blocks/custom_blocks.js';
import { pythonGenerator } from './generators/python_generator.js';
import './generators/custom_python_generator.js';
import { arduinoGenerator } from './generators/arduino_generator.js';
import { ESP32Serial } from './serial.js';
import { BluetoothSerial } from './bluetooth.js';
import { BluetoothCapacitor } from './bluetooth-capacitor.js';
import { Capacitor } from '@capacitor/core';
import { MicroPythonFlasher } from './flasher.js';
import { AIBuddy } from './ai-buddy.js';
import { TutorialSystem } from './tutorial-system.js';
import hljs from 'highlight.js/lib/core';
import python from 'highlight.js/lib/languages/python';
import cpp from 'highlight.js/lib/languages/cpp';
import * as THREE from 'three';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

// Register languages for syntax highlighting
hljs.registerLanguage('python', python);
hljs.registerLanguage('cpp', cpp);

let workspace;
let currentLanguage = 'python';
let esp32Serial = new ESP32Serial();
// Use Capacitor Bluetooth on iOS, Web Bluetooth on other platforms
let btSerial = Capacitor.getPlatform() === 'ios' ? new BluetoothCapacitor() : new BluetoothSerial();
let flasher = new MicroPythonFlasher();
let aiBuddy = new AIBuddy();
let tutorialSystem = null;
let isConnected = false;
let isBluetoothConnected = false;
let autoSaveTimeout;

// Three.js variables
let scene, camera, renderer, controls;
let currentModel = null;
let mixer = null;
let clock = new THREE.Clock();
let animations = [];
let isAnimationPlaying = false;

// Initialize Blockly workspace
function initBlockly() {
    const toolbox = document.getElementById('toolbox');

    workspace = Blockly.inject('blocklyDiv', {
        toolbox: toolbox,
        grid: {
            spacing: 20,
            length: 3,
            colour: '#ccc',
            snap: true
        },
        zoom: {
            controls: true,
            wheel: true,
            startScale: 1.0,
            maxScale: 3,
            minScale: 0.3,
            scaleSpeed: 1.2
        },
        trashcan: true
    });

    // Update code when workspace changes
    workspace.addChangeListener((event) => {
        updateCode();

        // Auto-validate tutorial steps when blocks are added
        if (tutorialSystem && tutorialSystem.currentTutorial) {
            // Only check on block creation/movement events
            if (event.type === Blockly.Events.BLOCK_CREATE ||
                event.type === Blockly.Events.BLOCK_MOVE) {
                checkTutorialProgress();
            }
        }

        // Auto-save workspace (debounced)
        clearTimeout(autoSaveTimeout);
        autoSaveTimeout = setTimeout(() => {
            const xml = Blockly.Xml.workspaceToDom(workspace);
            const xmlText = Blockly.Xml.domToText(xml);
            localStorage.setItem('blockly_workspace_autosave', xmlText);
        }, 1000);
    });
}

// Create confetti celebration
function createConfetti() {
    const colors = ['#f093fb', '#f5576c', '#4facfe', '#00f2fe', '#43e97b', '#38f9d7', '#fa709a', '#fee140'];
    const confettiCount = 50;

    for (let i = 0; i < confettiCount; i++) {
        setTimeout(() => {
            const confetti = document.createElement('div');
            confetti.className = 'confetti';
            confetti.style.left = Math.random() * window.innerWidth + 'px';
            confetti.style.top = '-10px';
            confetti.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
            confetti.style.animationDelay = Math.random() * 0.5 + 's';
            confetti.style.animationDuration = (Math.random() * 2 + 2) + 's';
            document.body.appendChild(confetti);

            // Remove after animation
            setTimeout(() => confetti.remove(), 5000);
        }, i * 30);
    }
}

// Auto-check tutorial progress when blocks change
let checkTimeout = null;
function checkTutorialProgress() {
    // Debounce - wait 1 second after last block change
    clearTimeout(checkTimeout);
    checkTimeout = setTimeout(async () => {
        if (!tutorialSystem || !tutorialSystem.currentTutorial) return;

        const validation = tutorialSystem.validateCurrentStep();

        if (validation.success) {
            // Step completed! Notify user
            const messagesContainer = document.getElementById('ai-chat-messages');
            const lastMessage = messagesContainer.lastElementChild;

            // Check if we haven't already auto-validated recently
            if (!lastMessage || !lastMessage.dataset.autoValidated) {
                // Celebration effects!
                createConfetti();

                // Add celebration message
                const celebrations = [
                    '🎉 Awesome! You nailed it!',
                    '⭐ Perfect! You\'re doing great!',
                    '🌟 Excellent work!',
                    '🎊 Fantastic! Keep it up!',
                    '💫 You\'re a natural!',
                    '🚀 Amazing job!',
                    '✨ Brilliant! Well done!'
                ];
                const celebration = celebrations[Math.floor(Math.random() * celebrations.length)];

                const autoMessage = addChatMessage(
                    `<div class="celebration-message">${celebration}</div>
                    ${validation.message}<br><br>Ready for the next step? 😊`,
                    'assistant',
                    true
                );
                autoMessage.dataset.autoValidated = 'true';

                // Update tutorial UI if it exists
                const currentStepIndex = tutorialSystem.currentStep;
                updateTutorialStepUI(currentStepIndex, 'completed');
            }
        }
    }, 1500); // Wait 1.5 seconds after last change
}

// Update generated code display
function updateCode() {
    const codeOutput = document.getElementById('code-output');
    let code = '';

    if (currentLanguage === 'python') {
        code = pythonGenerator.workspaceToCode(workspace);
    } else {
        code = arduinoGenerator.workspaceToCode(workspace);
    }

    // Apply syntax highlighting
    codeOutput.textContent = code;
    delete codeOutput.dataset.highlighted;
    hljs.highlightElement(codeOutput);
}

// Console logging
function logToConsole(message, type = 'info') {
    const consoleOutput = document.getElementById('console-output');
    const timestamp = new Date().toLocaleTimeString();
    let prefix = '[INFO]';

    if (type === 'error') prefix = '[ERROR]';
    else if (type === 'success') prefix = '[SUCCESS]';
    else if (type === 'serial') prefix = '';

    const line = type === 'serial' ? message : `${timestamp} ${prefix} ${message}\n`;
    consoleOutput.textContent += line;
    consoleOutput.scrollTop = consoleOutput.scrollHeight;
}

// Enable/disable buttons based on connection state
function updateButtonStates(connected, connectionType = 'usb') {
    if (connectionType === 'usb') {
        isConnected = connected;
    }

    const anyConnection = isConnected || isBluetoothConnected;

    // Upload and save work with both USB and Bluetooth
    document.getElementById('upload-btn').disabled = !anyConnection || currentLanguage !== 'python';
    document.getElementById('save-btn').disabled = !anyConnection || currentLanguage !== 'python';

    // Files only work with USB (need file system access)
    document.getElementById('files-btn').disabled = !isConnected || currentLanguage !== 'python';

    // Stop Code button works with both USB and Bluetooth
    document.getElementById('stop-code-btn').disabled = !anyConnection;

    // Interrupt (Stop) works with both USB and Bluetooth
    document.getElementById('interrupt-btn').disabled = !anyConnection;

    // Reset and serial input only work with USB
    document.getElementById('reset-btn').disabled = !isConnected;
    document.getElementById('serial-input').disabled = !isConnected;
    document.getElementById('send-serial').disabled = !isConnected;

    // Update button text
    document.getElementById('connect-btn').textContent = isConnected ? 'Disconnect' : 'Connect USB';

    // Update custom code buttons
    updateCustomCodeButtons();
}

// Event Listeners
document.getElementById('language-select').addEventListener('change', (e) => {
    currentLanguage = e.target.value;

    // Update code element class for syntax highlighting
    const codeOutput = document.getElementById('code-output');
    if (currentLanguage === 'python') {
        codeOutput.className = 'language-python';
    } else {
        codeOutput.className = 'language-cpp';
    }

    updateCode();
    updateButtonStates(isConnected);
});

// USB Connect
document.getElementById('connect-btn').addEventListener('click', async () => {
    try {
        if (isConnected) {
            await esp32Serial.disconnect();
            updateButtonStates(false);
            logToConsole('Disconnected from ESP32', 'info');
        } else {
            const connected = await esp32Serial.connect();
            if (connected) {
                updateButtonStates(true);
                logToConsole('Connected to ESP32 via USB!', 'success');
            }
        }
    } catch (error) {
        logToConsole('USB connection error: ' + error.message, 'error');
    }
});

// Bluetooth Connect
document.getElementById('bt-connect-btn').addEventListener('click', async () => {
    // Check if Bluetooth is supported (Web or Capacitor)
    const isIOS = Capacitor.getPlatform() === 'ios';
    const isSupported = isIOS ? await BluetoothCapacitor.isSupported() : BluetoothSerial.isSupported();

    if (!isSupported) {
        logToConsole('❌ Bluetooth not supported on this device', 'error');
        return;
    }

    try {
        if (isBluetoothConnected) {
            await btSerial.disconnect();
            isBluetoothConnected = false;
            updateButtonStates(false);
            document.getElementById('bt-connect-btn').textContent = '📱 Bluetooth';
            logToConsole('Disconnected from Bluetooth', 'info');
        } else {
            logToConsole('📱 Select your ESP32 Bluetooth device...', 'info');
            const connected = await btSerial.connect();
            if (connected) {
                isBluetoothConnected = true;
                updateButtonStates(true, 'bluetooth');
                document.getElementById('bt-connect-btn').textContent = '📱 Disconnect';
                logToConsole(`✅ Connected to ${btSerial.getDeviceName()} via Bluetooth!`, 'success');
                logToConsole('💡 You can now upload code wirelessly', 'info');
            }
        }
    } catch (error) {
        logToConsole('Bluetooth error: ' + error.message, 'error');
    }
});

// Stop Code button - Sends stop signal to running code
document.getElementById('stop-code-btn').addEventListener('click', async () => {
    try {
        if (isBluetoothConnected) {
            logToConsole('⏹ Stopping user code via Bluetooth...', 'info');
            // Send special stop command that sets _continue_running flag to False
            await btSerial.sendData('__STOP_USER_CODE__');
            await new Promise(resolve => setTimeout(resolve, 500));
            logToConsole('✅ Stop signal sent! Code should stop within 1 second.', 'success');
        } else if (isConnected) {
            await esp32Serial.interrupt();
            logToConsole('⏹ Stopped code via USB (Ctrl+C)', 'success');
        }
    } catch (error) {
        logToConsole('Stop error: ' + error.message, 'error');
    }
});

document.getElementById('upload-btn').addEventListener('click', async () => {
    if (currentLanguage !== 'python') {
        logToConsole('Arduino upload not supported. Copy code and use Arduino IDE.', 'error');
        return;
    }

    const code = document.getElementById('code-output').textContent;

    try {
        if (isBluetoothConnected) {
            // For Bluetooth: import and run user_code.py (allows stop/reload)
            logToConsole('📱 Running user_code.py via Bluetooth...', 'info');
            const runCommand = `
import sys
# Remove cached module to reload fresh code
if 'user_code' in sys.modules:
    del sys.modules['user_code']
# Import and run (this resets _continue_running to True)
import user_code
`;
            await btSerial.uploadCode(runCommand);
            logToConsole('✅ Started user_code.py wirelessly!', 'success');
        } else if (isConnected) {
            // For USB: run code directly
            logToConsole('Running code via USB...', 'info');
            await esp32Serial.uploadCode(code, currentLanguage, false);
            logToConsole('Code executed!', 'success');
        }
    } catch (error) {
        logToConsole('Upload error: ' + error.message, 'error');
    }
});

document.getElementById('save-btn').addEventListener('click', async () => {
    if (currentLanguage !== 'python') {
        logToConsole('Can only save MicroPython code', 'error');
        return;
    }

    const code = document.getElementById('code-output').textContent;

    try {
        if (isBluetoothConnected) {
            logToConsole('📱 Saving block code to user_code.py via Bluetooth...', 'info');
            await btSerial.saveToFile(code, 'user_code.py');
            logToConsole('✅ Saved to user_code.py! Will be imported by Bluetooth firmware.', 'success');
        } else if (isConnected) {
            logToConsole('Saving block code to user_code.py via USB...', 'info');
            await esp32Serial.saveToFile(code, 'user_code.py');
            logToConsole('✅ Saved to user_code.py! Will be imported by Bluetooth firmware.', 'success');
        }
    } catch (error) {
        logToConsole('Save error: ' + error.message, 'error');
    }
});

document.getElementById('files-btn').addEventListener('click', () => {
    document.getElementById('file-modal').classList.add('show');
});

document.getElementById('close-modal').addEventListener('click', () => {
    document.getElementById('file-modal').classList.remove('show');
});

// Close modal when clicking outside
document.getElementById('file-modal').addEventListener('click', (e) => {
    if (e.target.id === 'file-modal') {
        document.getElementById('file-modal').classList.remove('show');
    }
});

document.getElementById('list-files-btn').addEventListener('click', async () => {
    const fileList = document.getElementById('file-list');
    fileList.innerHTML = '<p>Loading files...</p>';

    try {
        await esp32Serial.listFiles();
        setTimeout(() => {
            fileList.innerHTML = '<p>Check Serial Monitor for file list</p>';
        }, 1000);
    } catch (error) {
        fileList.innerHTML = `<p style="color: red;">Error: ${error.message}</p>`;
    }
});

document.getElementById('read-file-btn').addEventListener('click', async () => {
    const filename = document.getElementById('read-filename').value.trim();

    if (!filename) {
        alert('Please enter a filename to read');
        return;
    }

    try {
        await esp32Serial.readFile(filename);
        logToConsole(`Reading ${filename}... (check serial monitor)`, 'info');
    } catch (error) {
        logToConsole(`Read error: ${error.message}`, 'error');
    }
});

document.getElementById('delete-file-btn').addEventListener('click', async () => {
    const filename = document.getElementById('delete-filename').value.trim();

    if (!filename) {
        alert('Please enter a filename to delete');
        return;
    }

    if (!confirm(`Delete ${filename}?`)) {
        return;
    }

    try {
        await esp32Serial.deleteFile(filename);
        logToConsole(`Deleting ${filename}...`, 'info');
        document.getElementById('delete-filename').value = '';
    } catch (error) {
        logToConsole(`Delete error: ${error.message}`, 'error');
    }
});

document.getElementById('interrupt-btn').addEventListener('click', async () => {
    try {
        if (isBluetoothConnected) {
            logToConsole('📱 Sending stop signals via Bluetooth...', 'info');
            // Send multiple Ctrl+C signals to ensure it gets through
            for (let i = 0; i < 5; i++) {
                await btSerial.sendData('\x03');
                await new Promise(resolve => setTimeout(resolve, 100));
            }
            logToConsole('✅ Stop signals sent via Bluetooth', 'success');
        } else if (isConnected) {
            await esp32Serial.interrupt();
            logToConsole('Sent interrupt signal (Ctrl+C)', 'info');
        }
    } catch (error) {
        logToConsole('Interrupt error: ' + error.message, 'error');
    }
});

document.getElementById('reset-btn').addEventListener('click', async () => {
    try {
        await esp32Serial.reset();
        logToConsole('ESP32 reset', 'info');
    } catch (error) {
        logToConsole('Reset error: ' + error.message, 'error');
    }
});

document.getElementById('copy-btn').addEventListener('click', () => {
    const code = document.getElementById('code-output').textContent;
    navigator.clipboard.writeText(code);
    logToConsole('Code copied to clipboard!', 'success');
});

document.getElementById('clear-console').addEventListener('click', () => {
    document.getElementById('console-output').textContent = '';
});

// Serial input - send data to ESP32
document.getElementById('send-serial').addEventListener('click', async () => {
    const input = document.getElementById('serial-input');
    const data = input.value;

    if (!data) return;

    try {
        await esp32Serial.sendData(data + '\n');
        logToConsole(`> ${data}`, 'info');
        input.value = '';
    } catch (error) {
        logToConsole(`Send error: ${error.message}`, 'error');
    }
});

// Allow Enter key to send
document.getElementById('serial-input').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        document.getElementById('send-serial').click();
    }
});

// Function to normalize indentation (remove common leading whitespace)
function normalizeIndentation(code) {
    const lines = code.split('\n');

    // Find minimum indentation (excluding empty lines)
    let minIndent = Infinity;
    for (const line of lines) {
        if (line.trim().length > 0) {
            const leadingSpaces = line.match(/^(\s*)/)[1].length;
            minIndent = Math.min(minIndent, leadingSpaces);
        }
    }

    // Remove the common indentation from all lines
    if (minIndent > 0 && minIndent !== Infinity) {
        return lines.map(line => line.slice(minIndent)).join('\n');
    }

    return code;
}

// Custom Code Tab - Upload to ESP32
document.getElementById('upload-custom-btn').addEventListener('click', async () => {
    let code = document.getElementById('custom-code-input').value.trim();

    if (!code) {
        logToConsole('⚠️ No code to upload', 'warning');
        return;
    }

    // Normalize indentation to remove common leading spaces
    code = normalizeIndentation(code);

    try {
        if (isBluetoothConnected) {
            logToConsole('📱 Uploading custom code via Bluetooth...', 'info');
            await btSerial.uploadCode(code);
            logToConsole('✅ Custom code executed wirelessly!', 'success');
        } else if (isConnected) {
            logToConsole('Uploading custom code via USB...', 'info');
            await esp32Serial.uploadCode(code, 'python', false);
            logToConsole('✅ Custom code executed!', 'success');
        }
    } catch (error) {
        logToConsole(`❌ Upload error: ${error.message}`, 'error');
    }
});

// Custom Code Tab - Save to main.py
document.getElementById('save-custom-btn').addEventListener('click', async () => {
    let code = document.getElementById('custom-code-input').value.trim();

    if (!code) {
        logToConsole('⚠️ No code to save', 'warning');
        return;
    }

    // Normalize indentation to remove common leading spaces
    code = normalizeIndentation(code);

    try {
        if (isBluetoothConnected) {
            logToConsole('📱 Saving custom code to main.py via Bluetooth...', 'info');
            await btSerial.saveToFile(code, 'main.py');
            logToConsole('✅ Saved to main.py wirelessly! Will run on boot.', 'success');
        } else if (isConnected) {
            logToConsole('Saving custom code to main.py via USB...', 'info');
            await esp32Serial.uploadCode(code, 'python', true);
            logToConsole('✅ Saved to main.py! Will run on boot.', 'success');
        }
    } catch (error) {
        logToConsole(`❌ Save error: ${error.message}`, 'error');
    }
});

// Custom Code Tab - Clear
document.getElementById('clear-custom-btn').addEventListener('click', () => {
    if (confirm('Clear all custom code?')) {
        document.getElementById('custom-code-input').value = '';
    }
});

// Custom Code Templates
const codeTemplates = {
    bluetooth: `from machine import Pin
import bluetooth
from micropython import const

_IRQ_CENTRAL_CONNECT = const(1)
_IRQ_CENTRAL_DISCONNECT = const(2)
_IRQ_GATTS_WRITE = const(3)

_UART_UUID = bluetooth.UUID("6E400001-B5A3-F393-E0A9-E50E24DCCA9E")
_UART_TX = (bluetooth.UUID("6E400003-B5A3-F393-E0A9-E50E24DCCA9E"), bluetooth.FLAG_NOTIFY,)
_UART_RX = (bluetooth.UUID("6E400002-B5A3-F393-E0A9-E50E24DCCA9E"), bluetooth.FLAG_WRITE,)
_UART_SERVICE = (_UART_UUID, (_UART_TX, _UART_RX),)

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
            print("BLE Connected")
        elif event == _IRQ_CENTRAL_DISCONNECT:
            conn_handle, _, _ = data
            if conn_handle in self._connections:
                self._connections.remove(conn_handle)
            self._advertise()
        elif event == _IRQ_GATTS_WRITE:
            conn_handle, value_handle = data
            if conn_handle in self._connections and value_handle == self._rx_handle:
                value = self._ble.gatts_read(self._rx_handle)
                cmd = value.decode().strip()
                # Special command to stop user code by setting flag
                if cmd == "__STOP_USER_CODE__":
                    try:
                        import user_code
                        user_code._continue_running = False
                        print("Stop signal sent to user code")
                    except:
                        print("No user code running")
                else:
                    try:
                        exec(cmd)
                    except Exception as e:
                        print(str(e))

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

ble = bluetooth.BLE()
uart = BLEUART(ble, name="ESP32-BT")
print("Bluetooth UART ready!")
print("Device name: ESP32-BT")
print("")
print("To run your block code, click 'Run Now' button")
print("To upload new code: Stop -> Save to user_code.py -> Run Now")
print("")

# Note: user_code is NOT auto-imported to allow stopping/reloading
# Use "Run Now" button to execute user_code.py`,

    blink: `from machine import Pin
import time

# Built-in LED on most ESP32 boards
led = Pin(2, Pin.OUT)

print("LED Blink started")

while True:
    led.value(1)  # Turn on
    time.sleep(1)
    led.value(0)  # Turn off
    time.sleep(1)`,

    wifi: `import network
import time

# WiFi credentials
SSID = "YourWiFiName"
PASSWORD = "YourPassword"

# Connect to WiFi
wlan = network.WLAN(network.STA_IF)
wlan.active(True)

print("Connecting to WiFi...")
wlan.connect(SSID, PASSWORD)

# Wait for connection
timeout = 10
while not wlan.isconnected() and timeout > 0:
    time.sleep(1)
    timeout -= 1
    print("Connecting...")

if wlan.isconnected():
    print("WiFi Connected!")
    print("IP address:", wlan.ifconfig()[0])
else:
    print("WiFi connection failed")`
};

// Load template when selected
document.getElementById('code-template').addEventListener('change', (e) => {
    const template = e.target.value;
    if (template && codeTemplates[template]) {
        document.getElementById('custom-code-input').value = codeTemplates[template];
        logToConsole(`📝 Loaded ${e.target.options[e.target.selectedIndex].text} template`, 'success');
    }
    // Reset dropdown
    e.target.value = '';
});

// Enable/disable custom code buttons based on connection
function updateCustomCodeButtons() {
    const anyConnection = isConnected || isBluetoothConnected;
    document.getElementById('upload-custom-btn').disabled = !anyConnection;
    document.getElementById('save-custom-btn').disabled = !anyConnection;
}

// Save Blocks to file
document.getElementById('save-blocks-btn').addEventListener('click', () => {
    const xml = Blockly.Xml.workspaceToDom(workspace);
    const xmlText = Blockly.Xml.domToText(xml);

    // Create blob and download
    const blob = new Blob([xmlText], { type: 'text/xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'blocks.xml';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    logToConsole('✅ Blocks saved to blocks.xml', 'success');
});

// Load Blocks from file
document.getElementById('load-blocks-btn').addEventListener('click', () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.xml';

    input.onchange = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                workspace.clear();
                const xml = Blockly.utils.xml.textToDom(event.target.result);
                Blockly.Xml.domToWorkspace(xml, workspace);
                logToConsole('✅ Blocks loaded from ' + file.name, 'success');
            } catch (error) {
                logToConsole(`❌ Error loading blocks: ${error.message}`, 'error');
            }
        };
        reader.readAsText(file);
    };

    input.click();
});


// Set up serial data listener
// Set up USB serial data listener
esp32Serial.onData = (data) => {
    // Check if raw output mode is enabled
    const showRaw = document.getElementById('raw-output-toggle')?.checked;

    if (showRaw) {
        // Show completely unfiltered output
        logToConsole(data, 'serial');
        return;
    }

    // Filter out REPL control messages for cleaner output
    let filtered = data
        .replace(/raw REPL; CTRL-B to exit\r?\n/g, '')
        .replace(/MicroPython v[\d.]+ on [\d-]+; .+\r?\n/g, '')
        .replace(/Type "help\(\)" for more information\.\r?\n/g, '')
        .replace(/>>>[\s]*/g, '')
        .replace(/\r/g, '');

    // Split into lines and clean up
    const lines = filtered.split('\n');
    const cleanedLines = [];

    for (let line of lines) {
        line = line.trim();

        // Skip REPL control sequences
        if (line === '' ||
            line === '>' ||
            line === '>>' ||
            line === 'OK' ||
            line.match(/^>+\s*$/)) {
            continue;
        }

        // Remove leading > characters but keep the content
        line = line.replace(/^>+\s*/, '');

        if (line.length > 0) {
            cleanedLines.push(line);
        }
    }

    let output = cleanedLines.join('\n');

    // Final cleanup - remove any trailing > characters
    output = output.replace(/>\s*$/, '');

    if (output.trim()) {
        logToConsole(output, 'serial');
    }
};

// Set up Bluetooth serial data listener
btSerial.onData = (data) => {
    logToConsole(data, 'serial');
};

// Flash MicroPython
document.getElementById('flash-btn').addEventListener('click', () => {
    document.getElementById('flash-modal').classList.add('show');
});

document.getElementById('close-flash-modal').addEventListener('click', () => {
    document.getElementById('flash-modal').classList.remove('show');
});

document.getElementById('flash-modal').addEventListener('click', (e) => {
    if (e.target.id === 'flash-modal') {
        document.getElementById('flash-modal').classList.remove('show');
    }
});

// Handle flash method radio buttons
document.querySelectorAll('input[name="flash-method"]').forEach(radio => {
    radio.addEventListener('change', (e) => {
        const fileInput = document.getElementById('firmware-file');
        const typeSelect = document.getElementById('esp32-type');

        if (e.target.value === 'upload') {
            fileInput.style.display = 'block';
            typeSelect.style.display = 'none';
        } else {
            fileInput.style.display = 'none';
            typeSelect.style.display = 'block';
        }
    });
});

document.getElementById('start-flash-btn').addEventListener('click', async () => {
    const flashMethod = document.querySelector('input[name="flash-method"]:checked').value;
    const chipType = document.getElementById('esp32-type').value;
    const fileInput = document.getElementById('firmware-file');
    const progressDiv = document.getElementById('flash-progress');
    const startBtn = document.getElementById('start-flash-btn');

    progressDiv.innerHTML = '';
    startBtn.disabled = true;

    flasher.onProgress = (message) => {
        progressDiv.textContent += message + '\n';
        progressDiv.scrollTop = progressDiv.scrollHeight;
    };

    try {
        if (flashMethod === 'upload') {
            // Use local file
            if (!fileInput.files || fileInput.files.length === 0) {
                throw new Error('Please select a firmware file first!');
            }

            const file = fileInput.files[0];
            const firmware = await file.arrayBuffer();

            await flasher.flashWithFirmware(firmware);
        } else {
            // Download from URL
            await flasher.flash(chipType);
        }

        startBtn.textContent = 'Done! Close & Connect';
        setTimeout(() => {
            startBtn.disabled = false;
            startBtn.textContent = 'Start Flashing';
        }, 3000);
    } catch (error) {
        startBtn.disabled = false;
        logToConsole('Flash failed: ' + error.message, 'error');
    }
});

// Toggle console minimize/maximize
document.getElementById('toggle-console').addEventListener('click', () => {
    const consolePanel = document.querySelector('.console-panel');
    const toggleBtn = document.getElementById('toggle-console');

    consolePanel.classList.toggle('minimized');

    if (consolePanel.classList.contains('minimized')) {
        toggleBtn.textContent = '▲ Maximize';
    } else {
        toggleBtn.textContent = '▼ Minimize';
    }

    // Resize Blockly workspace after animation completes
    setTimeout(() => {
        if (workspace) {
            Blockly.svgResize(workspace);
        }
    }, 300);
});

// Resizable panels
let isResizing = false;
let startX;
let startWidthWorkspace;
let startWidthCode;

const resizeHandle = document.querySelector('.resize-handle');
const workspacePanel = document.querySelector('.workspace-panel');
const codePanel = document.querySelector('.code-panel');

resizeHandle.addEventListener('mousedown', (e) => {
    isResizing = true;
    startX = e.clientX;
    startWidthWorkspace = workspacePanel.offsetWidth;
    startWidthCode = codePanel.offsetWidth;
    document.body.style.cursor = 'col-resize';
    e.preventDefault();
});

document.addEventListener('mousemove', (e) => {
    if (!isResizing) return;

    const deltaX = e.clientX - startX;
    const totalWidth = startWidthWorkspace + startWidthCode;

    let newWorkspaceWidth = startWidthWorkspace + deltaX;
    let newCodeWidth = totalWidth - newWorkspaceWidth;

    // Enforce minimum widths
    if (newWorkspaceWidth < 200) {
        newWorkspaceWidth = 200;
        newCodeWidth = totalWidth - 200;
    }
    if (newCodeWidth < 200) {
        newCodeWidth = 200;
        newWorkspaceWidth = totalWidth - 200;
    }

    workspacePanel.style.flex = `0 0 ${newWorkspaceWidth}px`;
    codePanel.style.flex = `0 0 ${newCodeWidth}px`;

    // Trigger Blockly resize
    if (workspace) {
        Blockly.svgResize(workspace);
    }
});

document.addEventListener('mouseup', () => {
    if (isResizing) {
        isResizing = false;
        document.body.style.cursor = '';
    }
});

// AI Assistant - Find and show blocks
function findAndShowBlock(query, silent = false) {
    const blockMap = {
        'program start': { category: null, blockType: 'program_start', description: 'Program Start' },
        'start': { category: null, blockType: 'program_start', description: 'Program Start' },
        'main': { category: null, blockType: 'program_start', description: 'Program Start' },
        'forever': { category: 'Loops', blockType: 'esp32_forever', description: 'Forever loop' },
        'forever loop': { category: 'Loops', blockType: 'esp32_forever', description: 'Forever loop' },
        'wait until': { category: 'Loops', blockType: 'esp32_wait_until', description: 'Wait until condition' },
        'repeat': { category: 'Loops', blockType: 'controls_repeat_ext', description: 'Repeat loop' },
        'while': { category: 'Loops', blockType: 'controls_whileUntil', description: 'While/Until loop' },
        'for': { category: 'Loops', blockType: 'controls_for', description: 'For loop' },
        'for loop': { category: 'Loops', blockType: 'controls_for', description: 'For loop' },
        'if': { category: 'Logic', blockType: 'controls_if', description: 'If statement' },
        'delay': { category: 'Timing', blockType: 'esp32_delay', description: 'Delay (milliseconds)' },
        'wait': { category: 'Timing', blockType: 'esp32_delay', description: 'Delay (milliseconds)' },
        'digital write': { category: 'ESP32 GPIO', blockType: 'esp32_digital_write', description: 'Digital write' },
        'digital read': { category: 'ESP32 GPIO', blockType: 'esp32_digital_read', description: 'Digital read' },
        'analog read': { category: 'ESP32 GPIO', blockType: 'esp32_analog_read', description: 'Analog read' },
        'pin mode': { category: 'ESP32 GPIO', blockType: 'esp32_pin_mode', description: 'Set pin mode' },
        'pwm': { category: 'ESP32 GPIO', blockType: 'esp32_pwm', description: 'PWM output' },
        'led': { category: 'Actuators', blockType: 'esp32_blink_led', description: 'Blink LED' },
        'blink': { category: 'Actuators', blockType: 'esp32_blink_led', description: 'Blink LED' },
        'servo': { category: 'Actuators', blockType: 'esp32_servo', description: 'Servo motor' },
        'button': { category: 'Sensors', blockType: 'esp32_button_pressed', description: 'Button pressed' },
        'dht': { category: 'Sensors', blockType: 'esp32_dht_read', description: 'DHT sensor' },
        'temperature': { category: 'Sensors', blockType: 'esp32_dht_read', description: 'DHT sensor' },
        'ultrasonic': { category: 'Sensors', blockType: 'esp32_ultrasonic', description: 'Ultrasonic sensor' },
        'wifi': { category: 'WiFi', blockType: 'esp32_wifi_connect', description: 'WiFi connect' },
        'print': { category: 'Serial', blockType: 'esp32_serial_println', description: 'Serial print' },
        'serial': { category: 'Serial', blockType: 'esp32_serial_println', description: 'Serial print' },
    };

    const searchTerm = query.toLowerCase().trim();

    // Try exact match first
    let match = blockMap[searchTerm];

    // If no exact match, try partial matching
    if (!match) {
        for (const [key, value] of Object.entries(blockMap)) {
            if (key.includes(searchTerm) || searchTerm.includes(key)) {
                match = value;
                break;
            }
        }
    }

    if (match) {
        // Check if query asks to "add" the block
        const shouldAdd = query.toLowerCase().includes('add') ||
                         query.toLowerCase().includes('create') ||
                         query.toLowerCase().includes('insert');

        if (match.category === null) {
            // This is a top-level block (like program_start)
            if (shouldAdd) {
                const newBlock = workspace.newBlock(match.blockType);
                newBlock.initSvg();
                newBlock.render();
                newBlock.moveBy(50, 50);
                if (!silent) logToConsole(`Added "${match.description}" block to workspace`, 'success');
            } else {
                if (!silent) logToConsole(`"${match.description}" is at the top of the toolbox`, 'success');
            }
            return true;
        }

        // Open the category
        const toolbox = workspace.getToolbox();
        const categories = toolbox.getToolboxItems();

        for (let cat of categories) {
            if (cat.getName() === match.category) {
                toolbox.setSelectedItem(cat);

                if (shouldAdd) {
                    // Add the block to workspace automatically
                    const newBlock = workspace.newBlock(match.blockType);
                    newBlock.initSvg();
                    newBlock.render();
                    newBlock.moveBy(100, 100);

                    if (!silent) logToConsole(`Added "${match.description}" to workspace from ${match.category}`, 'success');
                } else {
                    if (!silent) logToConsole(`Found "${match.description}" in ${match.category} category`, 'success');
                }
                return true;
            }
        }
    }

    if (!silent) logToConsole(`Couldn't find a block matching "${query}". Try: program start, forever, delay, led, wifi, button`, 'error');
    return false;
}

// ============ AI Buddy Chat Functions ============

// Add message to chat UI
function addChatMessage(content, role = 'user', allowHTML = false) {
    const messagesContainer = document.getElementById('ai-chat-messages');
    const messageDiv = document.createElement('div');
    messageDiv.className = `chat-message ${role}`;

    const contentDiv = document.createElement('div');
    contentDiv.className = 'chat-message-content';

    if (allowHTML && role === 'assistant') {
        contentDiv.innerHTML = content;
    } else {
        contentDiv.textContent = content;
    }

    const timeDiv = document.createElement('div');
    timeDiv.className = 'chat-message-time';
    timeDiv.textContent = new Date().toLocaleTimeString();

    messageDiv.appendChild(contentDiv);
    messageDiv.appendChild(timeDiv);
    messagesContainer.appendChild(messageDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;

    return messageDiv; // Return the message div for potential updates
}

// Show typing indicator
function showTypingIndicator() {
    const messagesContainer = document.getElementById('ai-chat-messages');
    const typingDiv = document.createElement('div');
    typingDiv.className = 'chat-message assistant';
    typingDiv.id = 'typing-indicator';

    const typingContent = document.createElement('div');
    typingContent.className = 'chat-typing';
    typingContent.innerHTML = '<span></span><span></span><span></span>';

    typingDiv.appendChild(typingContent);
    messagesContainer.appendChild(typingDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

// Remove typing indicator
function removeTypingIndicator() {
    const typingIndicator = document.getElementById('typing-indicator');
    if (typingIndicator) {
        typingIndicator.remove();
    }
}

// Update API key status indicator
function updateApiKeyStatus() {
    const indicator = document.getElementById('api-key-indicator');
    const hasKey = aiBuddy.hasApiKey();
    indicator.classList.toggle('active', hasKey);
    indicator.title = hasKey ? 'API Key configured' : 'API Key not configured';
}

// Send chat message
async function sendChatMessage() {
    const input = document.getElementById('ai-chat-input');
    const sendBtn = document.getElementById('ai-chat-send');
    const message = input.value.trim();

    if (!message) return;

    if (!aiBuddy.hasApiKey()) {
        addChatMessage('Please configure your Anthropic API key first.', 'assistant');
        document.getElementById('api-key-modal').classList.add('show');
        return;
    }

    // Add user message to chat
    addChatMessage(message, 'user');
    input.value = '';
    input.style.height = 'auto';

    // Disable input while processing
    input.disabled = true;
    sendBtn.disabled = true;

    // Show typing indicator
    showTypingIndicator();

    try {
        const response = await aiBuddy.sendMessage(message, workspace);
        removeTypingIndicator();

        // Format response with line breaks
        const formattedResponse = response.replace(/\n/g, '<br>');
        addChatMessage(formattedResponse, 'assistant', true);

        // Check if response mentions blocks and try to show them
        extractAndShowBlocks(response);
    } catch (error) {
        removeTypingIndicator();
        addChatMessage(`Error: ${error.message}. Please check your API key.`, 'assistant');
        console.error('AI Buddy error:', error);
    } finally {
        input.disabled = false;
        sendBtn.disabled = false;
        input.focus();
    }
}

// Extract block names from AI response and show them
function extractAndShowBlocks(response) {
    const blockKeywords = [
        'program start', 'forever', 'delay', 'digital write', 'analog read',
        'led', 'servo', 'button', 'dht', 'ultrasonic', 'wifi', 'print'
    ];

    for (const keyword of blockKeywords) {
        if (response.toLowerCase().includes(keyword)) {
            // Silently try to open the category (don't log to console)
            findAndShowBlock(keyword, true);
        }
    }
}

// Create interactive tutorial step UI
function createTutorialStepsUI(tutorial, currentStep = 0) {
    const container = document.createElement('div');
    container.className = 'tutorial-steps';
    container.id = 'active-tutorial';

    tutorial.steps.forEach((step, index) => {
        const stepDiv = document.createElement('div');
        stepDiv.className = 'tutorial-step';
        stepDiv.dataset.stepIndex = index;

        if (index < currentStep) {
            stepDiv.classList.add('completed');
        } else if (index === currentStep) {
            stepDiv.classList.add('current');
        } else {
            stepDiv.classList.add('pending');
        }

        const stepNumber = document.createElement('div');
        stepNumber.className = 'step-number';
        stepNumber.textContent = index < currentStep ? '✓' : (index + 1);

        const stepContent = document.createElement('div');
        stepContent.className = 'step-content';
        stepContent.textContent = step.instruction;

        const stepButton = document.createElement('button');
        stepButton.className = 'step-action-btn';
        stepButton.dataset.stepIndex = index;

        if (index < currentStep) {
            stepButton.textContent = 'Done ✓';
            stepButton.classList.add('success');
            stepButton.disabled = true;
        } else if (index === currentStep) {
            stepButton.textContent = 'Start';
            stepButton.onclick = () => handleTutorialStepClick(index, 'start');
        } else {
            stepButton.textContent = 'Waiting...';
            stepButton.disabled = true;
        }

        stepDiv.appendChild(stepNumber);
        stepDiv.appendChild(stepContent);
        stepDiv.appendChild(stepButton);
        container.appendChild(stepDiv);
    });

    return container;
}

// Handle tutorial step button clicks
async function handleTutorialStepClick(stepIndex, action) {
    const button = document.querySelector(`[data-step-index="${stepIndex}"].step-action-btn`);

    if (action === 'start') {
        // Execute the step (show block, etc.)
        button.textContent = 'Showing...';
        button.disabled = true;

        // Simulate AI calling execute_step
        await sendChatMessage('execute this step');

        setTimeout(() => {
            button.textContent = 'Check My Work';
            button.disabled = false;
            button.onclick = () => handleTutorialStepClick(stepIndex, 'check');
        }, 1000);

    } else if (action === 'check') {
        // Validate the step
        button.textContent = 'Checking...';
        button.disabled = true;

        // Simulate AI calling validate_step
        await sendChatMessage('check if I did this step correctly');
    }
}

// Update tutorial step UI
function updateTutorialStepUI(stepIndex, status) {
    const stepDiv = document.querySelector(`.tutorial-step[data-step-index="${stepIndex}"]`);
    const button = stepDiv.querySelector('.step-action-btn');
    const stepNumber = stepDiv.querySelector('.step-number');

    if (status === 'completed') {
        stepDiv.classList.remove('current');
        stepDiv.classList.add('completed');
        stepNumber.textContent = '✓';
        button.textContent = 'Done ✓';
        button.classList.add('success');
        button.disabled = true;

        // Move to next step
        const nextStepDiv = document.querySelector(`.tutorial-step[data-step-index="${stepIndex + 1}"]`);
        if (nextStepDiv) {
            nextStepDiv.classList.remove('pending');
            nextStepDiv.classList.add('current');
            const nextButton = nextStepDiv.querySelector('.step-action-btn');
            nextButton.textContent = 'Start';
            nextButton.disabled = false;
            nextButton.onclick = () => handleTutorialStepClick(stepIndex + 1, 'start');
        }
    }
}

// AI Buddy event listeners
document.getElementById('ai-chat-send').addEventListener('click', sendChatMessage);

document.getElementById('ai-chat-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendChatMessage();
    }
});

// Auto-resize textarea
document.getElementById('ai-chat-input').addEventListener('input', (e) => {
    e.target.style.height = 'auto';
    e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
});

// API Key modal handlers
document.getElementById('configure-api-btn').addEventListener('click', () => {
    document.getElementById('api-key-modal').classList.add('show');
});

document.getElementById('close-api-modal').addEventListener('click', () => {
    document.getElementById('api-key-modal').classList.remove('show');
});

document.getElementById('save-api-key-btn').addEventListener('click', () => {
    const input = document.getElementById('api-key-input');
    const key = input.value.trim();

    try {
        aiBuddy.saveApiKey(key);
        updateApiKeyStatus();
        alert('API key saved successfully!');
        document.getElementById('api-key-modal').classList.remove('show');
        input.value = '';
    } catch (error) {
        alert(error.message);
    }
});

document.getElementById('remove-api-key-btn').addEventListener('click', () => {
    if (confirm('Are you sure you want to remove the stored API key?')) {
        aiBuddy.removeApiKey();
        updateApiKeyStatus();
        alert('API key removed.');
        document.getElementById('api-key-modal').classList.remove('show');
    }
});

// Clear chat history
document.getElementById('clear-chat-btn').addEventListener('click', () => {
    if (confirm('Clear chat history? This will start a fresh conversation.')) {
        aiBuddy.clearHistory();
        const messagesContainer = document.getElementById('ai-chat-messages');
        messagesContainer.innerHTML = '';

        // Re-add welcome message
        const welcomeDiv = document.createElement('div');
        welcomeDiv.className = 'chat-message assistant';
        welcomeDiv.innerHTML = `
            <div class="chat-message-content">
                👋 Chat cleared! I'm ready to help you again. Ask me anything!
            </div>
        `;
        messagesContainer.appendChild(welcomeDiv);
    }
});

// Initialize Three.js scene
function initThreeJS() {
    const container = document.getElementById('three-container');

    // Scene
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1e1e1e);

    // Camera
    camera = new THREE.PerspectiveCamera(75, container.clientWidth / container.clientHeight, 0.1, 1000);
    camera.position.set(0, 5, 10);

    // Renderer
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    // Controls
    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(5, 10, 5);
    scene.add(directionalLight);

    // Grid
    const gridHelper = new THREE.GridHelper(20, 20, 0x444444, 0x222222);
    scene.add(gridHelper);

    // Animation loop
    function animate() {
        requestAnimationFrame(animate);

        // Update animation mixer
        if (mixer && isAnimationPlaying) {
            const delta = clock.getDelta();
            mixer.update(delta);
        }

        controls.update();
        renderer.render(scene, camera);
    }
    animate();

    // Handle window resize
    window.addEventListener('resize', () => {
        if (document.getElementById('layout-tab').classList.contains('active')) {
            camera.aspect = container.clientWidth / container.clientHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(container.clientWidth, container.clientHeight);
        }
    });
}

// Load FBX file
function loadFBXFile(file) {
    const reader = new FileReader();

    reader.onload = function(e) {
        const loader = new FBXLoader();

        try {
            const object = loader.parse(e.target.result);

            // Remove previous model and mixer
            if (currentModel) {
                scene.remove(currentModel);
            }
            if (mixer) {
                mixer.stopAllAction();
                mixer = null;
            }

            // Add new model
            currentModel = object;
            scene.add(object);

            // Center and scale the model
            const box = new THREE.Box3().setFromObject(object);
            const center = box.getCenter(new THREE.Vector3());
            const size = box.getSize(new THREE.Vector3());

            const maxDim = Math.max(size.x, size.y, size.z);
            const scale = 5 / maxDim;
            object.scale.multiplyScalar(scale);

            object.position.sub(center.multiplyScalar(scale));

            // Check for animations
            animations = object.animations || [];
            const animationControls = document.getElementById('animation-controls');

            if (animations.length > 0) {
                // Setup animation mixer
                mixer = new THREE.AnimationMixer(object);

                // Play all animations
                animations.forEach(clip => {
                    const action = mixer.clipAction(clip);
                    action.play();
                });

                // Show animation controls
                animationControls.style.display = 'flex';
                document.getElementById('animation-info').textContent =
                    `${animations.length} animation${animations.length > 1 ? 's' : ''} found`;

                isAnimationPlaying = true;
                document.getElementById('play-animation').style.display = 'none';
                document.getElementById('pause-animation').style.display = 'inline-block';

                logToConsole(`FBX model loaded with ${animations.length} animation(s)!`, 'success');
            } else {
                // Hide animation controls if no animations
                animationControls.style.display = 'none';
                logToConsole('FBX model loaded successfully (no animations)', 'success');
            }
        } catch (error) {
            logToConsole('Error loading FBX: ' + error.message, 'error');
        }
    };

    reader.readAsArrayBuffer(file);
}

// Tab switching
document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        const tabName = btn.dataset.tab;

        // Update buttons
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        // Update content
        document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
        document.getElementById(`${tabName}-tab`).classList.add('active');

        // Initialize Three.js when switching to layout tab
        if (tabName === 'layout' && !renderer) {
            initThreeJS();
        }

        // Resize renderer when switching to layout tab
        if (tabName === 'layout' && renderer) {
            const container = document.getElementById('three-container');
            camera.aspect = container.clientWidth / container.clientHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(container.clientWidth, container.clientHeight);
        }
    });
});

// FBX file loading
document.getElementById('load-fbx-btn').addEventListener('click', () => {
    document.getElementById('fbx-file').click();
});

document.getElementById('fbx-file').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        document.getElementById('fbx-filename').textContent = file.name;
        loadFBXFile(file);
    }
});

// Animation controls
document.getElementById('play-animation').addEventListener('click', () => {
    if (mixer) {
        isAnimationPlaying = true;
        mixer.timeScale = 1;
        document.getElementById('play-animation').style.display = 'none';
        document.getElementById('pause-animation').style.display = 'inline-block';
    }
});

document.getElementById('pause-animation').addEventListener('click', () => {
    isAnimationPlaying = false;
    document.getElementById('play-animation').style.display = 'inline-block';
    document.getElementById('pause-animation').style.display = 'none';
});

document.getElementById('reset-animation').addEventListener('click', () => {
    if (mixer) {
        mixer.stopAllAction();
        animations.forEach(clip => {
            const action = mixer.clipAction(clip);
            action.reset();
            action.play();
        });
        isAnimationPlaying = true;
        document.getElementById('play-animation').style.display = 'none';
        document.getElementById('pause-animation').style.display = 'inline-block';
    }
});

// Initialize on page load
window.addEventListener('load', () => {
    initBlockly();

    // Auto-load saved blocks
    const savedBlocks = localStorage.getItem('blockly_workspace_autosave');
    if (savedBlocks) {
        try {
            const xml = Blockly.utils.xml.textToDom(savedBlocks);
            Blockly.Xml.domToWorkspace(xml, workspace);
            console.log('Auto-loaded saved blocks');
        } catch (error) {
            console.error('Error auto-loading blocks:', error);
        }
    }

    updateButtonStates(false);
    updateApiKeyStatus();

    // Initialize tutorial system
    tutorialSystem = new TutorialSystem(workspace, loadFBXFile);
    aiBuddy.setTutorialSystem(tutorialSystem);

    // Show welcome message in AI Buddy
    const messagesContainer = document.getElementById('ai-chat-messages');
    if (messagesContainer && messagesContainer.children.length === 0) {
        const welcomeDiv = document.createElement('div');
        welcomeDiv.className = 'chat-message assistant';
        welcomeDiv.innerHTML = `
            <div class="chat-message-content">
                👋 Hi! I'm AI Buddy, your interactive programming teacher! I can:
                <br>• ✨ <strong>Show you</strong> where blocks are (not just tell you!)
                <br>• 📺 Load electronics wiring tutorials
                <br>• 🎯 Guide you step-by-step through building projects
                <br>• ✅ Check your work and celebrate your progress
                <br>• 💡 Answer any questions about programming
                <br><br>
                ${aiBuddy.hasApiKey() ? 'Try asking: "Where is the if block?" or "How do I blink an LED?"' : '⚠️ Click "Configure API Key" to get started!'}
            </div>
        `;
        messagesContainer.appendChild(welcomeDiv);
    }
});
