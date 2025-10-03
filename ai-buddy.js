/**
 * AI Buddy - Anthropic Claude-powered chat assistant for ResearchAce Visual Programmer
 */

export class AIBuddy {
    constructor() {
        this.apiKey = null;
        this.conversationHistory = [];
        this.isTyping = false;

        // Load API key from localStorage
        this.loadApiKey();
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

        try {
            // Build system prompt with context about the application
            const systemPrompt = this.buildSystemPrompt(blocklyWorkspace);

            // Call Anthropic API
            const response = await fetch('https://api.anthropic.com/v1/messages', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-api-key': this.apiKey,
                    'anthropic-version': '2023-06-01'
                },
                body: JSON.stringify({
                    model: 'claude-3-5-sonnet-20241022',
                    max_tokens: 1024,
                    system: systemPrompt,
                    messages: this.conversationHistory
                })
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error?.message || 'API request failed');
            }

            const data = await response.json();
            const assistantMessage = data.content[0].text;

            // Add assistant response to history
            this.conversationHistory.push({
                role: 'assistant',
                content: assistantMessage
            });

            return assistantMessage;
        } catch (error) {
            // Remove the user message if request failed
            this.conversationHistory.pop();
            throw error;
        }
    }

    /**
     * Build system prompt with context about the application
     */
    buildSystemPrompt(blocklyWorkspace) {
        let prompt = `You are AI Buddy, a helpful assistant for the ResearchAce Visual Programmer - a Blockly-based visual programming environment for ESP32 microcontrollers.

Your role is to:
1. Help users find the right blocks for their projects
2. Explain programming concepts in simple terms
3. Suggest how to build specific projects using available blocks
4. Debug code and provide helpful suggestions
5. Answer questions about ESP32, MicroPython, and Arduino

Available block categories:
- ESP32 GPIO: Pin control, digital/analog read/write, PWM
- Sensors: DHT (temp/humidity), ultrasonic distance, button
- Actuators: Servo motors, LED blinking
- WiFi: Connect to networks, check status
- Timing: Delays in milliseconds and microseconds
- Serial: Print to serial monitor
- Logic: If/else, comparisons, boolean operations
- Loops: Forever loops, while/until, repeat, for loops
- Math: Numbers, arithmetic operations
- Text: String handling
- Functions: Define and call custom functions with parameters
- Variables: Create and use variables
- Utility: Comments

When users ask about finding blocks, you can mention the specific block names and categories. Be concise and practical.`;

        // Add workspace context if available
        if (blocklyWorkspace) {
            const blockCount = blocklyWorkspace.getAllBlocks().length;
            prompt += `\n\nCurrent workspace: ${blockCount} blocks on canvas.`;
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
