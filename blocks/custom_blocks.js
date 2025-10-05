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
        this.setPreviousStatement(true, null);
        this.setNextStatement(true, null);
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

// Program Start Block - Main entry point
Blockly.Blocks['program_start'] = {
    init: function() {
        this.appendDummyInput()
            .appendField("🚀 Program Start");
        this.appendStatementInput("SETUP")
            .setCheck(null)
            .appendField("Setup:");
        this.appendStatementInput("MAIN")
            .setCheck(null)
            .appendField("Main:");
        this.setColour(230);
        this.setTooltip("Main program entry point - add forever loop in Main section");
        this.setDeletable(true);
    }
};

// Simple Program Block - Just code, build your own loops
Blockly.Blocks['simple_program'] = {
    init: function() {
        this.appendDummyInput()
            .appendField("🚀 Program");
        this.appendStatementInput("CODE")
            .setCheck(null)
            .appendField("Code:");
        this.setColour(230);
        this.setTooltip("Simple program block - add your code and create your own loops");
        this.setDeletable(true);
    }
};

// Function Definition Block
Blockly.Blocks['function_definition'] = {
    init: function() {
        this.appendDummyInput()
            .appendField("⚙️ Function")
            .appendField(new Blockly.FieldTextInput("myFunction"), "FUNCTION_NAME")
            .appendField("(")
            .appendField(new Blockly.FieldTextInput("param1, param2"), "PARAMS")
            .appendField(")");
        this.appendStatementInput("CODE")
            .setCheck(null)
            .appendField("Code:");
        this.appendValueInput("RETURN")
            .setCheck(null)
            .appendField("Return:");
        this.setColour(290);
        this.setTooltip("Define a function with parameters and return value");
    }
};

// Helper function to get list of defined functions
function getFunctionList() {
    const workspace = Blockly.getMainWorkspace();
    if (!workspace) return [['(no functions)', 'none']];

    const functionBlocks = workspace.getBlocksByType('function_definition', false);
    const functions = [];

    for (let i = 0; i < functionBlocks.length; i++) {
        const funcName = functionBlocks[i].getFieldValue('FUNCTION_NAME');
        if (funcName) {
            functions.push([funcName, funcName]);
        }
    }

    if (functions.length === 0) {
        return [['(no functions)', 'none']];
    }

    return functions;
}

// Function Call Block
Blockly.Blocks['function_call'] = {
    init: function() {
        this.appendDummyInput()
            .appendField("📞 Call")
            .appendField(new Blockly.FieldDropdown(function() {
                return getFunctionList();
            }), "FUNCTION_NAME")
            .appendField("(")
            .appendField(new Blockly.FieldTextInput("arg1, arg2"), "ARGS")
            .appendField(")");
        this.setOutput(true, null);
        this.setColour(290);
        this.setTooltip("Call a function with arguments");
    }
};

// Function Call Statement (doesn't return value)
Blockly.Blocks['function_call_statement'] = {
    init: function() {
        this.appendDummyInput()
            .appendField("📞 Call")
            .appendField(new Blockly.FieldDropdown(function() {
                return getFunctionList();
            }), "FUNCTION_NAME")
            .appendField("(")
            .appendField(new Blockly.FieldTextInput("arg1, arg2"), "ARGS")
            .appendField(")");
        this.setPreviousStatement(true, null);
        this.setNextStatement(true, null);
        this.setColour(290);
        this.setTooltip("Call a function (as a statement)");
    }
};

// Variable Assignment Block
Blockly.Blocks['variable_assign'] = {
    init: function() {
        this.appendValueInput("VALUE")
            .setCheck(null)
            .appendField("Set")
            .appendField(new Blockly.FieldVariable("variable"), "VAR")
            .appendField("to");
        this.setPreviousStatement(true, null);
        this.setNextStatement(true, null);
        this.setColour(330);
        this.setTooltip("Assign a value to a variable");
    }
};

// Variable Get Block
Blockly.Blocks['variable_get'] = {
    init: function() {
        this.appendDummyInput()
            .appendField(new Blockly.FieldVariable("variable"), "VAR");
        this.setOutput(true, null);
        this.setColour(330);
        this.setTooltip("Get variable value");
    }
};
