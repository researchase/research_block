import * as Blockly from 'blockly';
import './blocks/esp32_blocks.js';
import './blocks/custom_blocks.js';
import { pythonGenerator } from './generators/python_generator.js';
import './generators/custom_python_generator.js';
import { arduinoGenerator } from './generators/arduino_generator.js';
import { ESP32Serial } from './serial.js';
import { MicroPythonFlasher } from './flasher.js';
import hljs from 'highlight.js/lib/core';
import python from 'highlight.js/lib/languages/python';
import cpp from 'highlight.js/lib/languages/cpp';

// Register languages for syntax highlighting
hljs.registerLanguage('python', python);
hljs.registerLanguage('cpp', cpp);

let workspace;
let currentLanguage = 'python';
let esp32Serial = new ESP32Serial();
let flasher = new MicroPythonFlasher();
let isConnected = false;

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
    workspace.addChangeListener(() => updateCode());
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
function updateButtonStates(connected) {
    isConnected = connected;
    document.getElementById('upload-btn').disabled = !connected || currentLanguage !== 'python';
    document.getElementById('save-btn').disabled = !connected || currentLanguage !== 'python';
    document.getElementById('files-btn').disabled = !connected || currentLanguage !== 'python';
    document.getElementById('interrupt-btn').disabled = !connected;
    document.getElementById('reset-btn').disabled = !connected;
    document.getElementById('connect-btn').textContent = connected ? 'Disconnect' : 'Connect ESP32';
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
                logToConsole('Connected to ESP32!', 'success');
            }
        }
    } catch (error) {
        logToConsole('Connection error: ' + error.message, 'error');
    }
});

document.getElementById('upload-btn').addEventListener('click', async () => {
    if (currentLanguage !== 'python') {
        logToConsole('Arduino upload not supported. Copy code and use Arduino IDE.', 'error');
        return;
    }

    const code = document.getElementById('code-output').textContent;
    logToConsole('Running code on ESP32...', 'info');

    try {
        await esp32Serial.uploadCode(code, currentLanguage, false);
        logToConsole('Code executed!', 'success');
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
    logToConsole('Saving code to main.py...', 'info');

    try {
        await esp32Serial.uploadCode(code, currentLanguage, true);
        logToConsole('Code saved to main.py! Will run on boot.', 'success');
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
        await esp32Serial.interrupt();
        logToConsole('Sent interrupt signal (Ctrl+C)', 'info');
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

// Set up serial data listener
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
function findAndShowBlock(query) {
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
                logToConsole(`Added "${match.description}" block to workspace`, 'success');
            } else {
                logToConsole(`"${match.description}" is at the top of the toolbox`, 'success');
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

                    logToConsole(`Added "${match.description}" to workspace from ${match.category}`, 'success');
                } else {
                    logToConsole(`Found "${match.description}" in ${match.category} category`, 'success');
                }
                return true;
            }
        }
    }

    logToConsole(`Couldn't find a block matching "${query}". Try: program start, forever, delay, led, wifi, button`, 'error');
    return false;
}

// AI Assistant event listeners
document.getElementById('ai-submit').addEventListener('click', () => {
    const input = document.getElementById('ai-input');
    const query = input.value.trim();

    if (query) {
        logToConsole(`AI Query: ${query}`, 'info');
        findAndShowBlock(query);
        input.value = '';
    }
});

// Allow Enter key to submit
document.getElementById('ai-input').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        document.getElementById('ai-submit').click();
    }
});

// Initialize on page load
window.addEventListener('load', () => {
    initBlockly();
    updateButtonStates(false);
});
