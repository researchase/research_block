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
    const code = `  pinMode(${pin}, ${mode});\n`;
    return code;
};

// Digital Write
Arduino.forBlock['esp32_digital_write'] = function(block) {
    const pin = block.getFieldValue('PIN');
    const state = block.getFieldValue('STATE');
    const code = `  digitalWrite(${pin}, ${state});\n`;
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

// Delay
Arduino.forBlock['esp32_delay'] = function(block) {
    const time = block.getFieldValue('TIME');
    const code = `  delay(${time});\n`;
    return code;
};

// Delay Microseconds
Arduino.forBlock['esp32_delay_microseconds'] = function(block) {
    const time = block.getFieldValue('TIME');
    const code = `  delayMicroseconds(${time});\n`;
    return code;
};

// Serial Begin
Arduino.forBlock['esp32_serial_begin'] = function(block) {
    const baud = block.getFieldValue('BAUD');
    const code = `  Serial.begin(${baud});\n`;
    return code;
};

// Serial Print
Arduino.forBlock['esp32_serial_print'] = function(block) {
    const text = Arduino.valueToCode(block, 'TEXT', Arduino.ORDER_NONE) || '""';
    const code = `  Serial.print(${text});\n`;
    return code;
};

// Serial Println
Arduino.forBlock['esp32_serial_println'] = function(block) {
    const text = Arduino.valueToCode(block, 'TEXT', Arduino.ORDER_NONE) || '""';
    const code = `  Serial.println(${text});\n`;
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
    const code = `  for (int i = 0; i < ${times}; i++) {\n${branch}  }\n`;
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
    return `  while (${condition}) {\n${branch}  }\n`;
};

// Override workspaceToCode to wrap in setup() and loop()
Arduino.workspaceToCode = function(workspace) {
    this.init(workspace);
    const blocks = workspace.getTopBlocks(true);

    let setupCode = '';
    let loopCode = '';

    for (let i = 0; i < blocks.length; i++) {
        const code = this.blockToCode(blocks[i]);
        if (code) {
            // For now, put everything in loop - can be enhanced to detect setup vs loop
            loopCode += code;
        }
    }

    const fullCode = `void setup() {
${setupCode}
}

void loop() {
${loopCode}
}
`;

    return fullCode;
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
