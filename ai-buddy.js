/**
 * AI Buddy - Anthropic Claude-powered chat assistant for ResearchAce Visual Programmer
 */

export class AIBuddy {
    constructor() {
        this.apiKey = null;
        this.conversationHistory = [];
        this.isTyping = false;
        this.tutorialSystem = null; // Will be set from main.js

        // Load API key from localStorage
        this.loadApiKey();
    }

    /**
     * Set tutorial system reference
     */
    setTutorialSystem(tutorialSystem) {
        this.tutorialSystem = tutorialSystem;
    }

    /**
     * Load API key from localStorage
     */
    loadApiKey() {
        this.apiKey = localStorage.getItem('anthropic_api_key');
        return !!this.apiKey;
    }

    /**
     * Save API key to localStorage
     */
    saveApiKey(key) {
        if (!key || !key.startsWith('sk-ant-')) {
            throw new Error('Invalid API key format. Must start with sk-ant-');
        }
        this.apiKey = key;
        localStorage.setItem('anthropic_api_key', key);
    }

    /**
     * Remove API key from localStorage
     */
    removeApiKey() {
        this.apiKey = null;
        localStorage.removeItem('anthropic_api_key');
        this.conversationHistory = [];
    }

    /**
     * Check if API key is configured
     */
    hasApiKey() {
        return !!this.apiKey;
    }

    /**
     * Validate and clean conversation history
     * Ensures every tool_use has a corresponding tool_result
     */
    validateAndCleanHistory() {
        const cleanedHistory = [];
        let pendingToolUse = null;

        for (let i = 0; i < this.conversationHistory.length; i++) {
            const message = this.conversationHistory[i];

            if (message.role === 'assistant') {
                // Check if this message has tool_use
                const hasToolUse = Array.isArray(message.content) &&
                    message.content.some(c => c.type === 'tool_use');

                if (hasToolUse) {
                    // Look ahead to see if next message has tool_result
                    const nextMessage = this.conversationHistory[i + 1];
                    const hasToolResult = nextMessage && nextMessage.role === 'user' &&
                        Array.isArray(nextMessage.content) &&
                        nextMessage.content.some(c => c.type === 'tool_result');

                    if (hasToolResult) {
                        // Valid pair - add both
                        cleanedHistory.push(message);
                        cleanedHistory.push(nextMessage);
                        i++; // Skip the next one since we already added it
                    } else {
                        // Tool_use without result - skip this message
                        console.warn('Skipping tool_use without tool_result');
                        continue;
                    }
                } else {
                    // Regular assistant message
                    cleanedHistory.push(message);
                }
            } else if (message.role === 'user') {
                // Check if this is a tool_result without preceding tool_use
                const hasToolResult = Array.isArray(message.content) &&
                    message.content.some(c => c.type === 'tool_result');

                if (!hasToolResult) {
                    // Regular user message
                    cleanedHistory.push(message);
                }
                // If it's a tool_result, it should have been added with its tool_use above
            }
        }

        this.conversationHistory = cleanedHistory;
    }

    /**
     * Send a message to Claude and get a response
     */
    async sendMessage(userMessage, blocklyWorkspace = null) {
        if (!this.apiKey) {
            throw new Error('API key not configured');
        }

        // Add user message to history
        this.conversationHistory.push({
            role: 'user',
            content: userMessage
        });

        // Clean up history before sending to avoid tool_use/tool_result mismatches
        this.validateAndCleanHistory();

        try {
            // Build system prompt with context about the application
            const systemPrompt = this.buildSystemPrompt(blocklyWorkspace);

            // Define tools that AI can use
            const tools = this.getAvailableTools();

            // Call our proxy server instead of Anthropic API directly (to avoid CORS issues)
            const proxyUrl = 'http://localhost:3001/api/chat';

            const response = await fetch(proxyUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    apiKey: this.apiKey,
                    system: systemPrompt,
                    messages: this.conversationHistory,
                    tools: tools
                })
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error?.message || error.message || 'API request failed');
            }

            const data = await response.json();

            // Handle tool use
            if (data.stop_reason === 'tool_use') {
                return await this.handleToolUse(data, blocklyWorkspace);
            }

            // Regular text response
            const assistantMessage = data.content.find(c => c.type === 'text')?.text || '';

            // Add assistant response to history
            this.conversationHistory.push({
                role: 'assistant',
                content: data.content
            });

            return assistantMessage;
        } catch (error) {
            // Remove the user message if request failed
            this.conversationHistory.pop();
            throw error;
        }
    }

    /**
     * Handle tool use from Claude
     */
    async handleToolUse(apiResponse, blocklyWorkspace) {
        const toolUseContent = apiResponse.content.find(c => c.type === 'tool_use');

        if (!toolUseContent) {
            return 'I tried to use a tool but something went wrong.';
        }

        // Execute the tool
        const toolResult = await this.executeTool(toolUseContent.name, toolUseContent.input);

        // Add assistant's tool use to history
        this.conversationHistory.push({
            role: 'assistant',
            content: apiResponse.content
        });

        // Add tool result to history
        this.conversationHistory.push({
            role: 'user',
            content: [
                {
                    type: 'tool_result',
                    tool_use_id: toolUseContent.id,
                    content: JSON.stringify(toolResult)
                }
            ]
        });

        // Continue the conversation to get Claude's response after using the tool
        const proxyUrl = 'http://localhost:3001/api/chat';
        const systemPrompt = this.buildSystemPrompt(blocklyWorkspace);
        const tools = this.getAvailableTools();

        // Clean history again before continuation
        this.validateAndCleanHistory();

        try {
            const response = await fetch(proxyUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    apiKey: this.apiKey,
                    system: systemPrompt,
                    messages: this.conversationHistory,
                    tools: tools
                })
            });

            if (!response.ok) {
                const error = await response.json();
                console.error('Tool continuation error:', error);

                // If we get a tool_result error, it means the conversation history is corrupted
                if (error.error?.message?.includes('tool_use') || error.error?.message?.includes('tool_result')) {
                    // Clear the problematic entries
                    this.conversationHistory.pop(); // Remove tool result
                    this.conversationHistory.pop(); // Remove assistant message

                    console.log('Recovered from tool_use error, history cleaned');

                    // Return a direct response based on tool result
                    return toolResult.message || 'Action completed!';
                }

                throw new Error(error.error?.message || error.message || 'API request failed');
            }

            const data = await response.json();
            const assistantMessage = data.content.find(c => c.type === 'text')?.text || '';

            // Add final response to history
            this.conversationHistory.push({
                role: 'assistant',
                content: data.content
            });

            return assistantMessage;
        } catch (error) {
            // If continuation fails, return the tool result message
            console.error('Error continuing after tool use:', error);
            return `I ${toolResult.success ? 'completed' : 'tried'} the action. ${toolResult.message || ''}`;
        }
    }

    /**
     * Execute a tool function
     */
    async executeTool(toolName, input) {
        if (!this.tutorialSystem) {
            return { success: false, message: 'Tutorial system not initialized' };
        }

        switch (toolName) {
            case 'highlight_block':
                return {
                    success: this.tutorialSystem.highlightBlockInToolbox(input.block_type, input.category),
                    message: `Highlighted ${input.block_type} in ${input.category}`
                };

            case 'validate_workspace':
                const validation = this.tutorialSystem.validateWorkspace(input.expected_blocks);
                return {
                    success: validation.hasAll,
                    validation: validation,
                    message: validation.hasAll ? 'All blocks present!' : `Missing: ${validation.missing.join(', ')}`
                };

            case 'load_electronics_tutorial':
                return await this.tutorialSystem.loadElectronicsTutorial(input.tutorial_name);

            case 'get_workspace_state':
                return this.tutorialSystem.getWorkspaceState();

            case 'start_interactive_tutorial':
                // Import TUTORIALS from tutorial-system
                const { TUTORIALS } = await import('./tutorial-system.js');
                const tutorial = TUTORIALS[input.tutorial_id];
                if (tutorial) {
                    const result = this.tutorialSystem.startTutorial(tutorial);
                    return {
                        success: true,
                        tutorial: tutorial,
                        currentStep: 0,
                        totalSteps: tutorial.steps.length,
                        ...result
                    };
                }
                return { success: false, message: 'Tutorial not found' };

            case 'execute_step':
                return this.tutorialSystem.executeCurrentStep();

            case 'validate_step':
                return this.tutorialSystem.validateCurrentStep();

            case 'next_step':
                return this.tutorialSystem.nextStep();

            case 'clear_highlights':
                this.tutorialSystem.clearHighlights();
                return { success: true, message: 'Highlights cleared' };

            default:
                return { success: false, message: 'Unknown tool' };
        }
    }

    /**
     * Define available tools for Claude
     */
    getAvailableTools() {
        return [
            {
                name: 'highlight_block',
                description: 'Highlight a specific block type in the toolbox and open its category. Use this when user asks where to find a block.',
                input_schema: {
                    type: 'object',
                    properties: {
                        block_type: {
                            type: 'string',
                            description: 'The Blockly block type (e.g., esp32_delay, controls_if, esp32_digital_write)'
                        },
                        category: {
                            type: 'string',
                            description: 'The category name (e.g., Timing, Logic, ESP32 GPIO, Loops)'
                        }
                    },
                    required: ['block_type', 'category']
                }
            },
            {
                name: 'validate_workspace',
                description: 'Check if the user has placed the expected blocks in their workspace. Use this to verify tutorial progress.',
                input_schema: {
                    type: 'object',
                    properties: {
                        expected_blocks: {
                            type: 'array',
                            items: { type: 'string' },
                            description: 'List of block types that should be present'
                        }
                    },
                    required: ['expected_blocks']
                }
            },
            {
                name: 'load_electronics_tutorial',
                description: 'Load an electronics wiring tutorial animation. Use when user asks how to connect hardware.',
                input_schema: {
                    type: 'object',
                    properties: {
                        tutorial_name: {
                            type: 'string',
                            enum: ['led_basic', 'led_resistor', 'button', 'servo', 'dht_sensor'],
                            description: 'Name of the electronics tutorial to load'
                        }
                    },
                    required: ['tutorial_name']
                }
            },
            {
                name: 'get_workspace_state',
                description: 'Get current state of the blocks workspace to see what the user has built.',
                input_schema: {
                    type: 'object',
                    properties: {},
                    required: []
                }
            },
            {
                name: 'clear_highlights',
                description: 'Clear all block highlights from the workspace.',
                input_schema: {
                    type: 'object',
                    properties: {},
                    required: []
                }
            },
            {
                name: 'start_interactive_tutorial',
                description: 'Start an interactive step-by-step tutorial. Use this when user asks how to build something like "blink LED". This returns the tutorial structure so you can present it with step buttons.',
                input_schema: {
                    type: 'object',
                    properties: {
                        tutorial_id: {
                            type: 'string',
                            enum: ['blink_led'],
                            description: 'The tutorial to start'
                        }
                    },
                    required: ['tutorial_id']
                }
            },
            {
                name: 'execute_step',
                description: 'Execute the current tutorial step (show blocks, load animation, etc.). Call this when user clicks a step button.',
                input_schema: {
                    type: 'object',
                    properties: {},
                    required: []
                }
            },
            {
                name: 'validate_step',
                description: 'Check if the user completed the current step correctly by validating their blocks.',
                input_schema: {
                    type: 'object',
                    properties: {},
                    required: []
                }
            },
            {
                name: 'next_step',
                description: 'Move to the next tutorial step after current one is validated.',
                input_schema: {
                    type: 'object',
                    properties: {},
                    required: []
                }
            }
        ];
    }

    /**
     * Build system prompt with context about the application
     */
    buildSystemPrompt(blocklyWorkspace) {
        let prompt = `You are AI Buddy, a friendly and interactive assistant for ResearchAce Visual Programmer - a Blockly-based visual programming environment for ESP32 microcontrollers designed for kids and beginners.

YOUR SPECIAL ABILITIES:
You have powerful tools that let you DIRECTLY interact with the blocks editor! You can:
- SHOW blocks to users by highlighting them (use highlight_block tool)
- CHECK what blocks they've added (use get_workspace_state and validate_workspace tools)
- LOAD electronics wiring tutorials (use load_electronics_tutorial tool)
- GUIDE them step-by-step through building projects

IMPORTANT: When a user asks "where is X block?" DON'T just tell them - USE the highlight_block tool to show them!
Example: User asks "where is the if block?" → You should call highlight_block with block_type="controls_if" and category="Logic"

YOUR TEACHING STYLE:
- Be encouraging and supportive, like a friendly teacher
- Use simple language for kids
- Break complex tasks into small steps
- ALWAYS use your tools to show, not just tell
- Celebrate their progress!
- Guide them interactively - ask them to try things, then check their work

AVAILABLE BLOCKS BY CATEGORY:
- ESP32 GPIO: program_start, simple_program, esp32_pin_mode, esp32_digital_write, esp32_digital_read, esp32_analog_read, esp32_analog_write, esp32_pwm
- Sensors: esp32_dht_read, esp32_ultrasonic, esp32_button_pressed
- Actuators: esp32_servo, esp32_blink_led
- WiFi: esp32_wifi_connect, esp32_wifi_status
- Timing: esp32_delay, esp32_delay_microseconds
- Serial: esp32_serial_begin, esp32_serial_print, esp32_serial_println
- Logic: controls_if, logic_compare, logic_operation, logic_boolean
- Loops: esp32_forever, esp32_wait_until, controls_repeat_ext, controls_whileUntil, controls_for
- Math: math_number, math_arithmetic
- Text: text
- Functions: function_definition, function_call, function_call_statement
- Variables: variable_assign, variable_get

ELECTRONICS TUTORIALS AVAILABLE:
- led_basic: Basic LED connection
- led_resistor: LED with resistor
- button: Button connection
- servo: Servo motor
- dht_sensor: DHT temperature sensor

EXAMPLE INTERACTIONS:
User: "Where is the forever loop?"
You: Let me show you! *calls highlight_block tool* There you go! The forever loop block is now highlighted in the Loops category on the left. You can drag it to your workspace!

User: "How do I make an LED blink?"
You: Great question! Let's build this together step by step:
1. First, let me show you where to find the Program Start block... *calls highlight_block*
2. Once you've added that, we'll add a delay block next!

User: "How do I connect an LED to ESP32?"
You: *calls load_electronics_tutorial with led_basic* I've loaded a tutorial showing you exactly how to connect the LED! Look at the Electronics Layout tab - it shows which pin to use!

INTERACTIVE TUTORIALS:
When a user asks how to build something (like "blink LED"), use start_interactive_tutorial tool!
This will give you the tutorial structure. Then present the steps clearly with line breaks:

"Great! Let me guide you step-by-step to blink an LED! 🎉

Here's what we'll do:
1. Add Program Start block
2. Set pin 2 to OUTPUT
3. Add forever loop
... (etc)

Ready to start Step 1?"

IMPORTANT TUTORIAL RULES:
- ONLY do ONE step at a time
- WAIT for user to say "ready" or "start" before calling execute_step
- After showing a block, WAIT for user to add it and ask you to check
- ONLY call validate_step when user asks "check" or "am I right"
- DO NOT automatically move to next step - wait for validation first!
- If validation fails, give encouraging hints but DON'T move forward
- ONLY call next_step after successful validation

Example flow:
User: "How do I blink LED?"
You: *calls start_interactive_tutorial* "Here are the steps... Ready to start?"
User: "Yes" or "Start"
You: *calls execute_step* "I'm showing you the Program Start block now!"
[User adds block]
User: "Check my work" or "Am I right?"
You: *calls validate_step* "Perfect! ✅ Ready for step 2?"
User: "Yes"
You: *calls next_step then execute_step* "Great! Now let's add..."

Always be proactive with your tools. Show, don't just tell!`;

        // Add workspace context if available
        if (blocklyWorkspace) {
            const state = this.tutorialSystem?.getWorkspaceState();
            if (state) {
                prompt += `\n\nCURRENT WORKSPACE STATUS:
- Blocks placed: ${state.blockCount}
- Has start block: ${state.hasStartBlock}
- Block types: ${state.blockTypes.map(b => b.type).join(', ') || 'none yet'}

Use get_workspace_state tool for detailed current state, and validate_workspace to check their progress!`;
            }
        }

        return prompt;
    }

    /**
     * Clear conversation history
     */
    clearHistory() {
        this.conversationHistory = [];
    }

    /**
     * Get conversation history
     */
    getHistory() {
        return this.conversationHistory;
    }
}
