import * as Blockly from 'blockly';

// Create Arduino code generator
const Arduino = new Blockly.Generator('Arduino');

// Define order of operations for Arduino
Arduino.ORDER_ATOMIC = 0;
Arduino.ORDER_UNARY_POSTFIX = 1;
Arduino.ORDER_UNARY_PREFIX = 2;
Arduino.ORDER_MULTIPLICATIVE = 3;
Arduino.ORDER_ADDITIVE = 4;
Arduino.ORDER_SHIFT = 5;
Arduino.ORDER_RELATIONAL = 6;
Arduino.ORDER_EQUALITY = 7;
Arduino.ORDER_BITWISE_AND = 8;
Arduino.ORDER_BITWISE_XOR = 9;
Arduino.ORDER_BITWISE_OR = 10;
Arduino.ORDER_LOGICAL_AND = 11;
Arduino.ORDER_LOGICAL_OR = 12;
Arduino.ORDER_CONDITIONAL = 13;
Arduino.ORDER_ASSIGNMENT = 14;
Arduino.ORDER_NONE = 99;

// Pin Mode
Arduino.forBlock['esp32_pin_mode'] = function(block) {
    const pin = block.getFieldValue('PIN');
    const mode = block.getFieldValue('MODE');
    const code = `pinMode(${pin}, ${mode});\n`;
    return code;
};

// Digital Write
Arduino.forBlock['esp32_digital_write'] = function(block) {
    const pin = block.getFieldValue('PIN');
    const state = block.getFieldValue('STATE');
    const code = `digitalWrite(${pin}, ${state});\n`;
    return code;
};

// Digital Read
Arduino.forBlock['esp32_digital_read'] = function(block) {
    const pin = block.getFieldValue('PIN');
    const code = `digitalRead(${pin})`;
    return [code, Arduino.ORDER_ATOMIC];
};

// Analog Read
Arduino.forBlock['esp32_analog_read'] = function(block) {
    const pin = block.getFieldValue('PIN');
    const code = `analogRead(${pin})`;
    return [code, Arduino.ORDER_ATOMIC];
};

// ADC Setup
Arduino.forBlock['esp32_adc_setup'] = function(block) {
    const pin = block.getFieldValue('PIN');
    const atten = block.getFieldValue('ATTEN');

    let attenValue;
    if (atten === '0') attenValue = 'ADC_0db';
    else if (atten === '2.5') attenValue = 'ADC_2_5db';
    else if (atten === '6') attenValue = 'ADC_6db';
    else attenValue = 'ADC_11db';

    const code = `analogSetAttenuation(${attenValue});\n`;
    return code;
};

// Analog Write (PWM)
Arduino.forBlock['esp32_analog_write'] = function(block) {
    const pin = block.getFieldValue('PIN');
    const value = Arduino.valueToCode(block, 'VALUE', Arduino.ORDER_NONE) || '0';
    const code = `analogWrite(${pin}, ${value});\n`;
    return code;
};

// Delay
Arduino.forBlock['esp32_delay'] = function(block) {
    const time = block.getFieldValue('TIME');
    const code = `delay(${time});\n`;
    return code;
};

// Delay Microseconds
Arduino.forBlock['esp32_delay_microseconds'] = function(block) {
    const time = block.getFieldValue('TIME');
    const code = `delayMicroseconds(${time});\n`;
    return code;
};

// Serial Begin
Arduino.forBlock['esp32_serial_begin'] = function(block) {
    const baud = block.getFieldValue('BAUD');
    const code = `Serial.begin(${baud});\n`;
    return code;
};

// Serial Print
Arduino.forBlock['esp32_serial_print'] = function(block) {
    const text = Arduino.valueToCode(block, 'TEXT', Arduino.ORDER_NONE) || '""';
    const code = `Serial.print(${text});\n`;
    return code;
};

// Serial Println
Arduino.forBlock['esp32_serial_println'] = function(block) {
    const text = Arduino.valueToCode(block, 'TEXT', Arduino.ORDER_NONE) || '""';
    const code = `Serial.println(${text});\n`;
    return code;
};

// Add standard blocks support
Arduino.forBlock['math_number'] = function(block) {
    const code = parseFloat(block.getFieldValue('NUM'));
    return [code, Arduino.ORDER_ATOMIC];
};

Arduino.forBlock['text'] = function(block) {
    const code = '"' + block.getFieldValue('TEXT') + '"';
    return [code, Arduino.ORDER_ATOMIC];
};

Arduino.forBlock['logic_boolean'] = function(block) {
    const code = (block.getFieldValue('BOOL') === 'TRUE') ? 'true' : 'false';
    return [code, Arduino.ORDER_ATOMIC];
};

Arduino.forBlock['controls_repeat_ext'] = function(block) {
    const times = Arduino.valueToCode(block, 'TIMES', Arduino.ORDER_NONE) || '0';
    let branch = Arduino.statementToCode(block, 'DO');
    branch = Arduino.addLoopTrap(branch, block);
    const code = `for (int i = 0; i < ${times}; i++) {\n${branch}}\n`;
    return code;
};

Arduino.forBlock['controls_whileUntil'] = function(block) {
    const until = block.getFieldValue('MODE') === 'UNTIL';
    let condition = Arduino.valueToCode(block, 'BOOL', Arduino.ORDER_NONE) || 'false';
    if (until) {
        condition = '!' + condition;
    }
    let branch = Arduino.statementToCode(block, 'DO');
    branch = Arduino.addLoopTrap(branch, block);
    return `while (${condition}) {\n${branch}}\n`;
};

// Program Start Block
Arduino.forBlock['program_start'] = function(block) {
    // Get code without extra indentation by temporarily setting INDENT
    const originalIndent = Arduino.INDENT;
    Arduino.INDENT = '  ';
    const setupCode = Arduino.statementToCode(block, 'SETUP');
    const mainCode = Arduino.statementToCode(block, 'MAIN');
    Arduino.INDENT = originalIndent;

    const fullCode = `void setup() {
${setupCode || '  // Add setup code here\n'}
}

void loop() {
${mainCode || '  // Add main code here (use forever loop for continuous execution)\n'}
}
`;
    return fullCode;
};

// Simple Program Block
Arduino.forBlock['simple_program'] = function(block) {
    const originalIndent = Arduino.INDENT;
    Arduino.INDENT = '  ';
    const code = Arduino.statementToCode(block, 'CODE');
    Arduino.INDENT = originalIndent;

    const fullCode = `void setup() {
  // Add setup code in your main program
}

void loop() {
${code || '  // Add your code here\n'}
}
`;
    return fullCode;
};

// Function Definition
Arduino.forBlock['function_definition'] = function(block) {
    const functionName = block.getFieldValue('FUNCTION_NAME');
    const params = block.getFieldValue('PARAMS');
    const code = Arduino.statementToCode(block, 'CODE');
    const returnValue = Arduino.valueToCode(block, 'RETURN', Arduino.ORDER_NONE);

    let funcCode = `void ${functionName}(${params}) {\n`;
    if (code) {
        funcCode += code;
    }
    if (returnValue) {
        funcCode += `  return ${returnValue};\n`;
    }
    funcCode += `}\n\n`;
    return funcCode;
};

// Function Call (returns value)
Arduino.forBlock['function_call'] = function(block) {
    const functionName = block.getFieldValue('FUNCTION_NAME');
    const args = block.getFieldValue('ARGS');
    const code = `${functionName}(${args})`;
    return [code, Arduino.ORDER_FUNCTION_CALL];
};

// Function Call Statement
Arduino.forBlock['function_call_statement'] = function(block) {
    const functionName = block.getFieldValue('FUNCTION_NAME');
    const args = block.getFieldValue('ARGS');
    const code = `${functionName}(${args});\n`;
    return code;
};

// Variable Assignment
Arduino.forBlock['variable_assign'] = function(block) {
    const varName = Arduino.getVariableName(block.getFieldValue('VAR'));
    const value = Arduino.valueToCode(block, 'VALUE', Arduino.ORDER_NONE) || '0';
    const code = `${varName} = ${value};\n`;
    return code;
};

// Variable Get
Arduino.forBlock['variable_get'] = function(block) {
    const varName = Arduino.getVariableName(block.getFieldValue('VAR'));
    const code = varName;
    return [code, Arduino.ORDER_ATOMIC];
};

// Override workspaceToCode to only generate code from program_start or simple_program block
Arduino.workspaceToCode = function(workspace) {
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

    if (programCode || functionCode) {
        return functionCode + programCode;
    }

    // If no program block found, return empty Arduino template
    return `void setup() {
  // Add a "Program Start" or "Program" block to begin coding
}

void loop() {
  // Add a "Program Start" or "Program" block to begin coding
}
`;
};

Arduino.init = function(workspace) {
    // No special initialization needed
};

Arduino.finish = function(code) {
    return code;
};

Arduino.scrubNakedValue = function(line) {
    return '  ' + line + ';\n';
};

Arduino.quote_ = function(string) {
    return '"' + string.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/"/g, '\\"') + '"';
};

Arduino.scrub_ = function(block, code, opt_thisOnly) {
    const nextBlock = block.nextConnection && block.nextConnection.targetBlock();
    if (nextBlock && !opt_thisOnly) {
        return code + this.blockToCode(nextBlock);
    }
    return code;
};

Arduino.addLoopTrap = function(branch, block) {
    return branch;
};

// Export the generator
export { Arduino as arduinoGenerator };
