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

// ADC Setup
Python.forBlock['esp32_adc_setup'] = function(block) {
    const pin = block.getFieldValue('PIN');
    const atten = block.getFieldValue('ATTEN');

    let attenValue;
    if (atten === '0') attenValue = 'ADC.ATTN_0DB';
    else if (atten === '2.5') attenValue = 'ADC.ATTN_2_5DB';
    else if (atten === '6') attenValue = 'ADC.ATTN_6DB';
    else attenValue = 'ADC.ATTN_11DB';

    const code = `adc${pin} = ADC(Pin(${pin}))\nadc${pin}.atten(${attenValue})\n`;
    return code;
};

// Analog Write (PWM)
Python.forBlock['esp32_analog_write'] = function(block) {
    const pin = block.getFieldValue('PIN');
    const value = Python.valueToCode(block, 'VALUE', Python.ORDER_NONE) || '0';
    const code = `pwm${pin}.duty(int((${value} / 255) * 1023))\n`;
    return code;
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

// Override the workspaceToCode to only generate code from program_start or simple_program block
const originalWorkspaceToCode = Python.workspaceToCode.bind(Python);
Python.workspaceToCode = function(workspace) {
    this.init(workspace);
    const blocks = workspace.getTopBlocks(true);

    let programCode = '';
    let functionCode = '';

    // Collect all function definitions and find the main program block
    for (let i = 0; i < blocks.length; i++) {
        if (blocks[i].type === 'function_definition') {
            functionCode += this.blockToCode(blocks[i]);
        } else if (blocks[i].type === 'program_start' || blocks[i].type === 'simple_program') {
            programCode = this.blockToCode(blocks[i]);
        }
    }

    // Add necessary imports at the beginning
    const imports = `from machine import Pin, ADC
import time

`;

    if (programCode || functionCode) {
        return imports + functionCode + programCode;
    }

    // If no program block found, show helper message
    return `# Add a "Program Start" or "Program" block to begin coding
from machine import Pin, ADC
import time

# Your code will appear here once you add a program block
`;
};

// Export the generator
export { Python as pythonGenerator };
