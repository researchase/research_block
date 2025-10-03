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

// ADC Setup Block
Blockly.Blocks['esp32_adc_setup'] = {
    init: function() {
        this.appendDummyInput()
            .appendField("setup ADC pin")
            .appendField(new Blockly.FieldNumber(34, 0, 39), "PIN")
            .appendField("attenuation")
            .appendField(new Blockly.FieldDropdown([
                ["0dB (0-1.1V)", "0"],
                ["2.5dB (0-1.5V)", "2.5"],
                ["6dB (0-2.2V)", "6"],
                ["11dB (0-3.6V)", "11"]
            ]), "ATTEN");
        this.setPreviousStatement(true, null);
        this.setNextStatement(true, null);
        this.setColour(230);
        this.setTooltip("Configure ADC pin with attenuation (voltage range)");
    }
};

// Analog Write (PWM) Block
Blockly.Blocks['esp32_analog_write'] = {
    init: function() {
        this.appendValueInput("VALUE")
            .setCheck("Number")
            .appendField("analog write pin")
            .appendField(new Blockly.FieldNumber(25, 0, 39), "PIN")
            .appendField("value");
        this.setPreviousStatement(true, null);
        this.setNextStatement(true, null);
        this.setColour(230);
        this.setTooltip("Write analog value using PWM (0-255)");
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
