import { pythonGenerator as Python } from './python_generator.js';

// PWM
Python.forBlock['esp32_pwm'] = function(block) {
    const pin = block.getFieldValue('PIN');
    const duty = block.getFieldValue('DUTY');
    const code = `pwm${pin}.duty(${duty})\n`;
    return code;
};

// WiFi Connect
Python.forBlock['esp32_wifi_connect'] = function(block) {
    const ssid = Python.valueToCode(block, 'SSID', Python.ORDER_NONE) || '""';
    const password = Python.valueToCode(block, 'PASSWORD', Python.ORDER_NONE) || '""';
    const code = `wifi.connect(${ssid}, ${password})\n`;
    return code;
};

// WiFi Status
Python.forBlock['esp32_wifi_status'] = function(block) {
    const code = 'wifi.isconnected()';
    return [code, Python.ORDER_FUNCTION_CALL];
};

// DHT Sensor
Python.forBlock['esp32_dht_read'] = function(block) {
    const pin = block.getFieldValue('PIN');
    const type = block.getFieldValue('TYPE');
    const value = block.getFieldValue('VALUE');

    const code = `dht${pin}.${value}()`;
    return [code, Python.ORDER_FUNCTION_CALL];
};

// Ultrasonic
Python.forBlock['esp32_ultrasonic'] = function(block) {
    const trig = block.getFieldValue('TRIG');
    const echo = block.getFieldValue('ECHO');
    const code = `get_distance(${trig}, ${echo})`;
    return [code, Python.ORDER_FUNCTION_CALL];
};

// Blink LED
Python.forBlock['esp32_blink_led'] = function(block) {
    const pin = block.getFieldValue('PIN');
    const times = block.getFieldValue('TIMES');
    const delay = block.getFieldValue('DELAY');

    const code = `for _ in range(${times}):\n    pin${pin}.value(1)\n    time.sleep_ms(${delay})\n    pin${pin}.value(0)\n    time.sleep_ms(${delay})\n`;
    return code;
};

// Servo
Python.forBlock['esp32_servo'] = function(block) {
    const pin = block.getFieldValue('PIN');
    const angle = block.getFieldValue('ANGLE');
    const duty = Math.round(40 + (angle / 180) * 115); // Convert angle to duty cycle
    const code = `servo${pin}.duty(${duty})\n`;
    return code;
};

// Button Pressed
Python.forBlock['esp32_button_pressed'] = function(block) {
    const pin = block.getFieldValue('PIN');
    const code = `pin${pin}.value() == 0`;
    return [code, Python.ORDER_RELATIONAL];
};

// Forever Loop
Python.forBlock['esp32_forever'] = function(block) {
    // Ensure proper indentation inside the loop
    const savedIndent = Python.INDENT;
    Python.INDENT = savedIndent + '  ';
    const branch = Python.statementToCode(block, 'DO') || Python.INDENT + 'pass\n';
    Python.INDENT = savedIndent;

    // Add stop flag check for Bluetooth control
    const code = `while _continue_running:\n${branch}`;
    return code;
};

// Wait Until
Python.forBlock['esp32_wait_until'] = function(block) {
    const condition = Python.valueToCode(block, 'CONDITION', Python.ORDER_NONE) || 'False';
    const code = `while _continue_running and not (${condition}):\n    time.sleep_ms(10)\n`;
    return code;
};

// Comment
Python.forBlock['esp32_comment'] = function(block) {
    const comment = block.getFieldValue('COMMENT');
    const code = `# ${comment}\n`;
    return code;
};

// Program Start - Main entry point
Python.forBlock['program_start'] = function(block) {
    // Temporarily disable indent for top-level blocks in setup/main
    const originalIndent = Python.INDENT;
    Python.INDENT = '';
    const setupCode = Python.statementToCode(block, 'SETUP');
    const mainCode = Python.statementToCode(block, 'MAIN');
    Python.INDENT = originalIndent;

    let code = '# Control flag for stopping code via Bluetooth\n';
    code += '_continue_running = True\n\n';
    code += '# Setup (runs once)\n';
    code += setupCode || '# Add setup code here\n';
    code += '\n# Main\n';
    code += mainCode || '# Add main code here (use forever loop for continuous execution)\n';
    return code;
};

// Simple Program - Just code
Python.forBlock['simple_program'] = function(block) {
    const originalIndent = Python.INDENT;
    Python.INDENT = '';
    const code = Python.statementToCode(block, 'CODE');
    Python.INDENT = originalIndent;

    let fullCode = '# Control flag for stopping code via Bluetooth\n';
    fullCode += '_continue_running = True\n\n';
    fullCode += code || '# Add your code here\n';
    return fullCode;
};

// Function Definition
Python.forBlock['function_definition'] = function(block) {
    const functionName = block.getFieldValue('FUNCTION_NAME');
    const params = block.getFieldValue('PARAMS');
    const code = Python.statementToCode(block, 'CODE');
    const returnValue = Python.valueToCode(block, 'RETURN', Python.ORDER_NONE);

    let funcCode = `def ${functionName}(${params}):\n`;
    if (code) {
        funcCode += code;
    }
    if (returnValue) {
        funcCode += `    return ${returnValue}\n`;
    } else if (!code) {
        funcCode += `    pass\n`;
    }
    funcCode += '\n';
    return funcCode;
};

// Function Call (returns value)
Python.forBlock['function_call'] = function(block) {
    const functionName = block.getFieldValue('FUNCTION_NAME');
    const args = block.getFieldValue('ARGS');
    const code = `${functionName}(${args})`;
    return [code, Python.ORDER_FUNCTION_CALL];
};

// Function Call Statement
Python.forBlock['function_call_statement'] = function(block) {
    const functionName = block.getFieldValue('FUNCTION_NAME');
    const args = block.getFieldValue('ARGS');
    const code = `${functionName}(${args})\n`;
    return code;
};

// Variable Assignment
Python.forBlock['variable_assign'] = function(block) {
    const varName = Python.getVariableName(block.getFieldValue('VAR'));
    const value = Python.valueToCode(block, 'VALUE', Python.ORDER_NONE) || '0';
    const code = `${varName} = ${value}\n`;
    return code;
};

// Variable Get
Python.forBlock['variable_get'] = function(block) {
    const varName = Python.getVariableName(block.getFieldValue('VAR'));
    const code = varName;
    return [code, Python.ORDER_ATOMIC];
};
