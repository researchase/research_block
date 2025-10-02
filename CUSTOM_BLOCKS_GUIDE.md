# Creating Custom Blocks for ESP32 Blockly Programmer

This guide shows you how to create your own custom blocks for the ESP32 visual programmer.

## Quick Start

Custom blocks are already included! Check out these new categories in the toolbox:

- **Sensors** - DHT temperature/humidity, ultrasonic distance, buttons
- **Actuators** - Servo motors, LED blink helper
- **WiFi** - Connect to WiFi, check connection status
- **Utility** - Comments, custom loops

## How to Create Your Own Custom Blocks

### Step 1: Define the Block (Visual Appearance)

Add to `blocks/custom_blocks.js`:

```javascript
import * as Blockly from 'blockly';

Blockly.Blocks['my_custom_block'] = {
    init: function() {
        // Add fields to your block
        this.appendDummyInput()
            .appendField("my custom block")
            .appendField(new Blockly.FieldNumber(0, 0, 100), "VALUE");

        // Configure the block
        this.setPreviousStatement(true, null);  // Can connect above
        this.setNextStatement(true, null);      // Can connect below
        this.setColour(230);                     // Block color
        this.setTooltip("Description of what this block does");
    }
};
```

### Step 2: Add Code Generator (Python)

Add to `generators/custom_python_generator.js`:

```javascript
import { pythonGenerator as Python } from './python_generator.js';

Python.forBlock['my_custom_block'] = function(block) {
    const value = block.getFieldValue('VALUE');
    const code = `my_function(${value})\n`;
    return code;
};
```

### Step 3: Add to Toolbox

Edit `index.html`, find the `<xml id="toolbox">` section and add:

```xml
<category name="My Category" colour="#FF6B6B">
    <block type="my_custom_block"></block>
</category>
```

### Step 4: Import in main.js (if new file)

If you created a new file, import it in `main.js`:

```javascript
import './blocks/my_new_blocks.js';
import './generators/my_new_generators.js';
```

## Block Field Types

### Number Input
```javascript
.appendField(new Blockly.FieldNumber(defaultValue, min, max), "FIELD_NAME")
```

### Dropdown Menu
```javascript
.appendField(new Blockly.FieldDropdown([
    ["Option 1", "VALUE1"],
    ["Option 2", "VALUE2"]
]), "FIELD_NAME")
```

### Text Input
```javascript
.appendField(new Blockly.FieldTextInput("default text"), "FIELD_NAME")
```

### Checkbox
```javascript
.appendField(new Blockly.FieldCheckbox("TRUE"), "FIELD_NAME")
```

### Value Input (accepts another block)
```javascript
this.appendValueInput("INPUT_NAME")
    .setCheck("Number")  // or "String", "Boolean", null for any
    .appendField("label:");
```

### Statement Input (accepts stack of blocks)
```javascript
this.appendStatementInput("DO")
    .setCheck(null)
    .appendField("do:");
```

## Block Return Types

### Statement Block (no return value)
```javascript
this.setPreviousStatement(true, null);
this.setNextStatement(true, null);
```

### Value Block (returns a value)
```javascript
this.setOutput(true, "Number");  // or "String", "Boolean", null
```

## Examples

### Example 1: LED RGB Block
```javascript
// Block definition
Blockly.Blocks['esp32_rgb_led'] = {
    init: function() {
        this.appendDummyInput()
            .appendField("RGB LED pin")
            .appendField(new Blockly.FieldNumber(2, 0, 39), "PIN")
            .appendField("R:")
            .appendField(new Blockly.FieldNumber(255, 0, 255), "RED")
            .appendField("G:")
            .appendField(new Blockly.FieldNumber(0, 0, 255), "GREEN")
            .appendField("B:")
            .appendField(new Blockly.FieldNumber(0, 0, 255), "BLUE");
        this.setPreviousStatement(true, null);
        this.setNextStatement(true, null);
        this.setColour(290);
        this.setTooltip("Set RGB LED color");
    }
};

// Code generator
Python.forBlock['esp32_rgb_led'] = function(block) {
    const pin = block.getFieldValue('PIN');
    const r = block.getFieldValue('RED');
    const g = block.getFieldValue('GREEN');
    const b = block.getFieldValue('BLUE');
    const code = `neopixel[0] = (${r}, ${g}, ${b})\nneopixel.write()\n`;
    return code;
};
```

### Example 2: HTTP GET Request Block
```javascript
// Block definition
Blockly.Blocks['esp32_http_get'] = {
    init: function() {
        this.appendValueInput("URL")
            .setCheck("String")
            .appendField("HTTP GET");
        this.setOutput(true, "String");
        this.setColour(20);
        this.setTooltip("Make HTTP GET request");
    }
};

// Code generator
Python.forBlock['esp32_http_get'] = function(block) {
    const url = Python.valueToCode(block, 'URL', Python.ORDER_NONE) || '""';
    const code = `urequests.get(${url}).text`;
    return [code, Python.ORDER_FUNCTION_CALL];
};
```

### Example 3: OLED Display Block
```javascript
// Block definition
Blockly.Blocks['esp32_oled_text'] = {
    init: function() {
        this.appendValueInput("TEXT")
            .setCheck("String")
            .appendField("OLED display");
        this.appendDummyInput()
            .appendField("at x:")
            .appendField(new Blockly.FieldNumber(0, 0, 128), "X")
            .appendField("y:")
            .appendField(new Blockly.FieldNumber(0, 0, 64), "Y");
        this.setPreviousStatement(true, null);
        this.setNextStatement(true, null);
        this.setColour(160);
        this.setTooltip("Display text on OLED screen");
    }
};

// Code generator
Python.forBlock['esp32_oled_text'] = function(block) {
    const text = Python.valueToCode(block, 'TEXT', Python.ORDER_NONE) || '""';
    const x = block.getFieldValue('X');
    const y = block.getFieldValue('Y');
    const code = `oled.text(${text}, ${x}, ${y})\noled.show()\n`;
    return code;
};
```

## Tips

1. **Test Your Blocks**: After creating a block, drag it to the workspace and check the generated code
2. **Use Descriptive Names**: Block type names should be unique and descriptive (e.g., `esp32_sensor_dht22`)
3. **Color Coding**: Use similar colors for related blocks
4. **Tooltips**: Always add helpful tooltips
5. **Default Values**: Set sensible defaults for number inputs

## Block Colors

Common color schemes:
- GPIO/Digital: `#5C81A6` (blue)
- Sensors: `#8B4789` (purple)
- Actuators: `#A66B5C` (brown)
- WiFi/Network: `#147A8B` (teal)
- Timing: `#5CA65C` (green)
- Logic: `#5C68A6` (blue-gray)
- Loops: `#5CA68D` (mint)

## Online Block Builder

For complex blocks, use Google's Blockly Developer Tools:
https://blockly-demo.appspot.com/static/demos/blockfactory/index.html

This visual tool helps you design blocks without writing code!

## Need Help?

Check out existing blocks in:
- `blocks/esp32_blocks.js` - Basic ESP32 blocks
- `blocks/custom_blocks.js` - Advanced custom blocks
- `generators/python_generator.js` - Python code generators
- `generators/custom_python_generator.js` - Custom code generators

Happy block building! 🎨
