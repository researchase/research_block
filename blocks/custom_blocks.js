import * as Blockly from 'blockly';

// ============================================
// ADVANCED ESP32 BLOCKS - EXAMPLES
// ============================================

// PWM (Pulse Width Modulation) Block
Blockly.Blocks['esp32_pwm'] = {
    init: function() {
        this.appendDummyInput()
            .appendField("PWM pin")
            .appendField(new Blockly.FieldNumber(0, 0, 39), "PIN")
            .appendField("duty")
            .appendField(new Blockly.FieldNumber(512, 0, 1023), "DUTY");
        this.setPreviousStatement(true, null);
        this.setNextStatement(true, null);
        this.setColour(160);
        this.setTooltip("Set PWM duty cycle (0-1023) on a pin");
    }
};

// WiFi Connect Block
Blockly.Blocks['esp32_wifi_connect'] = {
    init: function() {
        this.appendDummyInput()
            .appendField("WiFi connect to");
        this.appendValueInput("SSID")
            .setCheck("String")
            .appendField("SSID:");
        this.appendValueInput("PASSWORD")
            .setCheck("String")
            .appendField("Password:");
        this.setPreviousStatement(true, null);
        this.setNextStatement(true, null);
        this.setColour(20);
        this.setTooltip("Connect to WiFi network");
    }
};

// WiFi Status Block
Blockly.Blocks['esp32_wifi_status'] = {
    init: function() {
        this.appendDummyInput()
            .appendField("WiFi connected?");
        this.setOutput(true, "Boolean");
        this.setColour(20);
        this.setTooltip("Check if connected to WiFi");
    }
};

// DHT Temperature/Humidity Sensor Block
Blockly.Blocks['esp32_dht_read'] = {
    init: function() {
        this.appendDummyInput()
            .appendField("DHT")
            .appendField(new Blockly.FieldDropdown([
                ["DHT11", "DHT11"],
                ["DHT22", "DHT22"]
            ]), "TYPE")
            .appendField("pin")
            .appendField(new Blockly.FieldNumber(4, 0, 39), "PIN")
            .appendField("read")
            .appendField(new Blockly.FieldDropdown([
                ["temperature", "temperature"],
                ["humidity", "humidity"]
            ]), "VALUE");
        this.setOutput(true, "Number");
        this.setColour(290);
        this.setTooltip("Read temperature or humidity from DHT sensor");
    }
};

// Ultrasonic Distance Sensor Block
Blockly.Blocks['esp32_ultrasonic'] = {
    init: function() {
        this.appendDummyInput()
            .appendField("ultrasonic distance")
            .appendField("trigger pin")
            .appendField(new Blockly.FieldNumber(5, 0, 39), "TRIG")
            .appendField("echo pin")
            .appendField(new Blockly.FieldNumber(18, 0, 39), "ECHO");
        this.setOutput(true, "Number");
        this.setColour(290);
        this.setTooltip("Read distance in cm from HC-SR04 sensor");
    }
};

// LED Blink Helper Block
Blockly.Blocks['esp32_blink_led'] = {
    init: function() {
        this.appendDummyInput()
            .appendField("blink LED on pin")
            .appendField(new Blockly.FieldNumber(2, 0, 39), "PIN")
            .appendField("times")
            .appendField(new Blockly.FieldNumber(3, 1, 100), "TIMES")
            .appendField("delay")
            .appendField(new Blockly.FieldNumber(500, 10, 10000), "DELAY")
            .appendField("ms");
        this.setPreviousStatement(true, null);
        this.setNextStatement(true, null);
        this.setColour(230);
        this.setTooltip("Blink an LED multiple times");
    }
};

// Servo Motor Block
Blockly.Blocks['esp32_servo'] = {
    init: function() {
        this.appendDummyInput()
            .appendField("servo pin")
            .appendField(new Blockly.FieldNumber(13, 0, 39), "PIN")
            .appendField("angle")
            .appendField(new Blockly.FieldNumber(90, 0, 180), "ANGLE");
        this.setPreviousStatement(true, null);
        this.setNextStatement(true, null);
        this.setColour(160);
        this.setTooltip("Set servo motor angle (0-180 degrees)");
    }
};

// Button with Debounce Block
Blockly.Blocks['esp32_button_pressed'] = {
    init: function() {
        this.appendDummyInput()
            .appendField("button on pin")
            .appendField(new Blockly.FieldNumber(0, 0, 39), "PIN")
            .appendField("pressed?");
        this.setOutput(true, "Boolean");
        this.setColour(230);
        this.setTooltip("Check if button is pressed (with debounce)");
    }
};

// Text Block (for WiFi SSID/Password)
Blockly.Blocks['text'] = {
    init: function() {
        this.appendDummyInput()
            .appendField(new Blockly.FieldTextInput(""), "TEXT");
        this.setOutput(true, "String");
        this.setColour(160);
        this.setTooltip("Text string");
    }
};

// Forever Loop Block
Blockly.Blocks['esp32_forever'] = {
    init: function() {
        this.appendDummyInput()
            .appendField("forever");
        this.appendStatementInput("DO")
            .setCheck(null);
        this.setColour(120);
        this.setTooltip("Repeat forever (while True)");
    }
};

// Wait Until Block
Blockly.Blocks['esp32_wait_until'] = {
    init: function() {
        this.appendValueInput("CONDITION")
            .setCheck("Boolean")
            .appendField("wait until");
        this.setPreviousStatement(true, null);
        this.setNextStatement(true, null);
        this.setColour(120);
        this.setTooltip("Wait until condition is true");
    }
};

// Comment Block
Blockly.Blocks['esp32_comment'] = {
    init: function() {
        this.appendDummyInput()
            .appendField("# comment:")
            .appendField(new Blockly.FieldTextInput("add your comment here"), "COMMENT");
        this.setPreviousStatement(true, null);
        this.setNextStatement(true, null);
        this.setColour(0);
        this.setTooltip("Add a comment to your code");
    }
};
