import * as Blockly from 'blockly';
import { pythonGenerator } from 'blockly/python';

// Use pythonGenerator directly instead of assigning to Blockly.Python
const Python = pythonGenerator;

// Pin Mode
Python.forBlock['esp32_pin_mode'] = function(block) {
    const pin = block.getFieldValue('PIN');
    const mode = block.getFieldValue('MODE');

    let modeCode = '';
    if (mode === 'OUTPUT') {
        modeCode = 'Pin.OUT';
    } else if (mode === 'INPUT') {
        modeCode = 'Pin.IN';
    } else if (mode === 'INPUT_PULLUP') {
        modeCode = 'Pin.IN, Pin.PULL_UP';
    }

    const code = `pin${pin} = Pin(${pin}, ${modeCode})\n`;
    return code;
};

// Digital Write
Python.forBlock['esp32_digital_write'] = function(block) {
    const pin = block.getFieldValue('PIN');
    const state = block.getFieldValue('STATE') === 'HIGH' ? '1' : '0';
    const code = `pin${pin}.value(${state})\n`;
    return code;
};

// Digital Read
Python.forBlock['esp32_digital_read'] = function(block) {
    const pin = block.getFieldValue('PIN');
    const code = `pin${pin}.value()`;
    return [code, Python.ORDER_FUNCTION_CALL];
};

// Analog Read
Python.forBlock['esp32_analog_read'] = function(block) {
    const pin = block.getFieldValue('PIN');
    const code = `ADC(Pin(${pin})).read()`;
    return [code, Python.ORDER_FUNCTION_CALL];
};

// Delay
Python.forBlock['esp32_delay'] = function(block) {
    const time = block.getFieldValue('TIME');
    const code = `time.sleep_ms(${time})\n`;
    return code;
};

// Delay Microseconds
Python.forBlock['esp32_delay_microseconds'] = function(block) {
    const time = block.getFieldValue('TIME');
    const code = `time.sleep_us(${time})\n`;
    return code;
};

// Serial Begin (not needed in MicroPython, but we'll add a comment)
Python.forBlock['esp32_serial_begin'] = function(block) {
    const baud = block.getFieldValue('BAUD');
    const code = `# Serial initialized at ${baud} baud (default in MicroPython)\n`;
    return code;
};

// Serial Print
Python.forBlock['esp32_serial_print'] = function(block) {
    const text = Python.valueToCode(block, 'TEXT', Python.ORDER_NONE) || "''";
    const code = `print(${text}, end='')\n`;
    return code;
};

// Serial Println
Python.forBlock['esp32_serial_println'] = function(block) {
    const text = Python.valueToCode(block, 'TEXT', Python.ORDER_NONE) || "''";
    const code = `print(${text})\n`;
    return code;
};

// Override the workspaceToCode to add imports
const originalWorkspaceToCode = Python.workspaceToCode.bind(Python);
Python.workspaceToCode = function(workspace) {
    let code = originalWorkspaceToCode(workspace);

    // Add necessary imports at the beginning
    const imports = `from machine import Pin, ADC
import time

`;
    return imports + code;
};

// Export the generator
export { Python as pythonGenerator };
