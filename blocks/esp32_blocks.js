import * as Blockly from 'blockly';

// ESP32 Pin Mode Block
Blockly.Blocks['esp32_pin_mode'] = {
    init: function() {
        this.appendDummyInput()
            .appendField("set pin")
            .appendField(new Blockly.FieldNumber(0, 0, 39), "PIN")
            .appendField("to")
            .appendField(new Blockly.FieldDropdown([
                ["OUTPUT", "OUTPUT"],
                ["INPUT", "INPUT"],
                ["INPUT_PULLUP", "INPUT_PULLUP"]
            ]), "MODE");
        this.setPreviousStatement(true, null);
        this.setNextStatement(true, null);
        this.setColour(230);
        this.setTooltip("Configure a pin as input or output");
    }
};

// Digital Write Block
Blockly.Blocks['esp32_digital_write'] = {
    init: function() {
        this.appendDummyInput()
            .appendField("digital write pin")
            .appendField(new Blockly.FieldNumber(0, 0, 39), "PIN")
            .appendField("to")
            .appendField(new Blockly.FieldDropdown([
                ["HIGH", "HIGH"],
                ["LOW", "LOW"]
            ]), "STATE");
        this.setPreviousStatement(true, null);
        this.setNextStatement(true, null);
        this.setColour(230);
        this.setTooltip("Write HIGH or LOW to a digital pin");
    }
};

// Digital Read Block
Blockly.Blocks['esp32_digital_read'] = {
    init: function() {
        this.appendDummyInput()
            .appendField("digital read pin")
            .appendField(new Blockly.FieldNumber(0, 0, 39), "PIN");
        this.setOutput(true, "Boolean");
        this.setColour(230);
        this.setTooltip("Read the value from a digital pin");
    }
};

// Analog Read Block
Blockly.Blocks['esp32_analog_read'] = {
    init: function() {
        this.appendDummyInput()
            .appendField("analog read pin")
            .appendField(new Blockly.FieldNumber(0, 0, 39), "PIN");
        this.setOutput(true, "Number");
        this.setColour(230);
        this.setTooltip("Read analog value from a pin (0-4095)");
    }
};

// Delay Block
Blockly.Blocks['esp32_delay'] = {
    init: function() {
        this.appendDummyInput()
            .appendField("delay")
            .appendField(new Blockly.FieldNumber(1000, 0), "TIME")
            .appendField("ms");
        this.setPreviousStatement(true, null);
        this.setNextStatement(true, null);
        this.setColour(120);
        this.setTooltip("Pause execution for specified milliseconds");
    }
};

// Delay Microseconds Block
Blockly.Blocks['esp32_delay_microseconds'] = {
    init: function() {
        this.appendDummyInput()
            .appendField("delay")
            .appendField(new Blockly.FieldNumber(1000, 0), "TIME")
            .appendField("μs");
        this.setPreviousStatement(true, null);
        this.setNextStatement(true, null);
        this.setColour(120);
        this.setTooltip("Pause execution for specified microseconds");
    }
};

// Serial Begin Block
Blockly.Blocks['esp32_serial_begin'] = {
    init: function() {
        this.appendDummyInput()
            .appendField("serial begin at")
            .appendField(new Blockly.FieldDropdown([
                ["9600", "9600"],
                ["115200", "115200"],
                ["57600", "57600"],
                ["38400", "38400"]
            ]), "BAUD")
            .appendField("baud");
        this.setPreviousStatement(true, null);
        this.setNextStatement(true, null);
        this.setColour(160);
        this.setTooltip("Initialize serial communication");
    }
};

// Serial Print Block
Blockly.Blocks['esp32_serial_print'] = {
    init: function() {
        this.appendValueInput("TEXT")
            .setCheck(null)
            .appendField("serial print");
        this.setPreviousStatement(true, null);
        this.setNextStatement(true, null);
        this.setColour(160);
        this.setTooltip("Print to serial without newline");
    }
};

// Serial Println Block
Blockly.Blocks['esp32_serial_println'] = {
    init: function() {
        this.appendValueInput("TEXT")
            .setCheck(null)
            .appendField("serial println");
        this.setPreviousStatement(true, null);
        this.setNextStatement(true, null);
        this.setColour(160);
        this.setTooltip("Print to serial with newline");
    }
};
