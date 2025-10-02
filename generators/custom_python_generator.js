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
    const branch = Python.statementToCode(block, 'DO');
    const code = `while True:\n${branch}`;
    return code;
};

// Wait Until
Python.forBlock['esp32_wait_until'] = function(block) {
    const condition = Python.valueToCode(block, 'CONDITION', Python.ORDER_NONE) || 'False';
    const code = `while not (${condition}):\n    time.sleep_ms(10)\n`;
    return code;
};

// Comment
Python.forBlock['esp32_comment'] = function(block) {
    const comment = block.getFieldValue('COMMENT');
    const code = `# ${comment}\n`;
    return code;
};
