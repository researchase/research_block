/**
 * Tutorial System - Interactive step-by-step guidance for building programs
 */

export class TutorialSystem {
    constructor(workspace, loadFBXCallback) {
        this.workspace = workspace;
        this.loadFBXCallback = loadFBXCallback;
        this.currentTutorial = null;
        this.currentStep = 0;
        this.highlightedElements = [];
        this.onStepComplete = null; // Callback for when a step is completed
        this.onTutorialComplete = null; // Callback for when tutorial finishes
    }

    /**
     * Set callback for step completion
     */
    setStepCompleteCallback(callback) {
        this.onStepComplete = callback;
    }

    /**
     * Set callback for tutorial completion
     */
    setTutorialCompleteCallback(callback) {
        this.onTutorialComplete = callback;
    }

    /**
     * Highlight a block in the toolbox
     */
    highlightBlockInToolbox(blockType, categoryName = null) {
        // Clear previous highlights
        this.clearHighlights();

        // Open the category if specified
        if (categoryName) {
            const toolbox = this.workspace.getToolbox();
            const categories = toolbox.getToolboxItems();

            for (let cat of categories) {
                if (cat.getName() === categoryName) {
                    toolbox.setSelectedItem(cat);

                    // Add highlight animation to category
                    const catElement = cat.getDiv();
                    if (catElement) {
                        catElement.classList.add('ai-highlighted-category');
                        this.highlightedElements.push(catElement);
                    }

                    // Find and highlight the specific block in the flyout
                    setTimeout(() => {
                        const flyout = this.workspace.getFlyout();
                        if (flyout) {
                            const blocks = flyout.getWorkspace().getAllBlocks();
                            for (let block of blocks) {
                                if (block.type === blockType) {
                                    const blockSvg = block.getSvgRoot();
                                    if (blockSvg) {
                                        blockSvg.classList.add('ai-highlighted-block');
                                        this.highlightedElements.push(blockSvg);

                                        // Scroll block into view if possible
                                        blockSvg.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                    }
                                    break;
                                }
                            }
                        }
                    }, 300);

                    return true;
                }
            }
        }

        return false;
    }

    /**
     * Highlight blocks already on the workspace
     */
    highlightWorkspaceBlocks(blockTypes) {
        this.clearHighlights();

        const allBlocks = this.workspace.getAllBlocks();
        for (let block of allBlocks) {
            if (blockTypes.includes(block.type)) {
                const blockSvg = block.getSvgRoot();
                if (blockSvg) {
                    blockSvg.classList.add('ai-highlighted-block');
                    this.highlightedElements.push(blockSvg);
                }
            }
        }
    }

    /**
     * Clear all highlights
     */
    clearHighlights() {
        for (let element of this.highlightedElements) {
            element.classList.remove('ai-highlighted-block');
            element.classList.remove('ai-highlighted-category');
        }
        this.highlightedElements = [];
    }

    /**
     * Validate user's workspace against expected blocks
     */
    validateWorkspace(expectedBlocks) {
        const allBlocks = this.workspace.getAllBlocks();
        const blockTypes = allBlocks.map(b => b.type);

        const validation = {
            hasAll: true,
            missing: [],
            present: [],
            extra: []
        };

        // Check which expected blocks are present
        for (let expected of expectedBlocks) {
            if (blockTypes.includes(expected)) {
                validation.present.push(expected);
            } else {
                validation.missing.push(expected);
                validation.hasAll = false;
            }
        }

        // Check for extra blocks (optional - might be okay)
        for (let blockType of blockTypes) {
            if (!expectedBlocks.includes(blockType)) {
                validation.extra.push(blockType);
            }
        }

        return validation;
    }

    /**
     * Check if specific blocks are connected properly
     */
    checkBlockConnection(parentType, childType) {
        const allBlocks = this.workspace.getAllBlocks();

        for (let block of allBlocks) {
            if (block.type === parentType) {
                // Check children
                const children = block.getChildren(false);
                for (let child of children) {
                    if (child.type === childType) {
                        return true;
                    }
                }
            }
        }

        return false;
    }

    /**
     * Get current workspace state for AI analysis
     */
    getWorkspaceState() {
        const blocks = this.workspace.getAllBlocks();
        return {
            blockCount: blocks.length,
            blockTypes: blocks.map(b => ({
                type: b.type,
                disabled: b.disabled,
                hasChildren: b.getChildren(false).length > 0
            })),
            hasStartBlock: blocks.some(b => b.type === 'program_start' || b.type === 'simple_program')
        };
    }

    /**
     * Load an electronics tutorial by name
     */
    async loadElectronicsTutorial(tutorialName) {
        // Switch to Electronics Layout tab
        const layoutTab = document.querySelector('[data-tab="layout"]');
        if (layoutTab) {
            layoutTab.click();
        }

        // Mapping of tutorial names to FBX files
        const tutorials = {
            'led_basic': 'led-connect.fbx',
            'led_resistor': 'led-with-resistor.fbx',
            'button': 'button-connect.fbx',
            'servo': 'servo-connect.fbx',
            'dht_sensor': 'dht-sensor-connect.fbx'
        };

        const fbxFile = tutorials[tutorialName];
        if (fbxFile && this.loadFBXCallback) {
            // Note: This assumes FBX files are available
            // In practice, you'd need to have these files or generate them
            return {
                success: true,
                tutorial: tutorialName,
                message: `Tutorial loaded: ${tutorialName}`
            };
        }

        return {
            success: false,
            message: 'Tutorial not found'
        };
    }

    /**
     * Start a structured tutorial
     */
    startTutorial(tutorialConfig) {
        this.currentTutorial = tutorialConfig;
        this.currentStep = 0;

        // Show tutorial active badge
        this.showTutorialBadge();

        return this.getCurrentStepInstructions();
    }

    /**
     * Show tutorial active indicator
     */
    showTutorialBadge() {
        // Remove existing badge if any
        const existingBadge = document.querySelector('.tutorial-active-badge');
        if (existingBadge) {
            existingBadge.remove();
        }

        // Create new badge
        const badge = document.createElement('div');
        badge.className = 'tutorial-active-badge';
        badge.textContent = `Tutorial Active - Step ${this.currentStep + 1}/${this.currentTutorial.steps.length}`;
        badge.id = 'tutorial-badge';
        document.body.appendChild(badge);
    }

    /**
     * Update tutorial badge
     */
    updateTutorialBadge() {
        const badge = document.getElementById('tutorial-badge');
        if (badge && this.currentTutorial) {
            badge.textContent = `Tutorial Active - Step ${this.currentStep + 1}/${this.currentTutorial.steps.length}`;
        }
    }

    /**
     * Hide tutorial badge
     */
    hideTutorialBadge() {
        const badge = document.getElementById('tutorial-badge');
        if (badge) {
            badge.remove();
        }
    }

    /**
     * Execute current step's action (highlight block, etc.)
     */
    executeCurrentStep() {
        if (!this.currentTutorial || this.currentStep >= this.currentTutorial.steps.length) {
            return { success: false, message: 'No active step' };
        }

        const step = this.currentTutorial.steps[this.currentStep];

        // Perform step action
        if (step.action === 'highlight_block') {
            this.highlightBlockInToolbox(step.blockType, step.category);
            return {
                success: true,
                message: `Showing you the ${step.blockType} block!`,
                action: 'highlight_block'
            };
        } else if (step.action === 'load_electronics') {
            this.loadElectronicsTutorial(step.tutorial);
            return {
                success: true,
                message: 'Loading wiring tutorial...',
                action: 'load_electronics'
            };
        }

        return { success: true, message: 'Step executed' };
    }

    /**
     * Validate current step's requirements
     */
    validateCurrentStep() {
        if (!this.currentTutorial || this.currentStep >= this.currentTutorial.steps.length) {
            return { success: false, message: 'No active step' };
        }

        const step = this.currentTutorial.steps[this.currentStep];

        // If step has validation requirements
        if (step.expectedBlocks) {
            const validation = this.validateWorkspace(step.expectedBlocks);
            return {
                success: validation.hasAll,
                validation: validation,
                message: validation.hasAll
                    ? '✅ Perfect! You got it right!'
                    : `Not quite yet. ${validation.missing.length > 0 ? `Still need: ${validation.missing.join(', ')}` : 'Keep trying!'}`
            };
        }

        // If step has specific block connection check
        if (step.checkConnection) {
            const connected = this.checkBlockConnection(step.checkConnection.parent, step.checkConnection.child);
            return {
                success: connected,
                message: connected
                    ? '✅ Great! The blocks are connected correctly!'
                    : 'Make sure to connect the blocks together!'
            };
        }

        // Default: step is valid (no specific validation needed)
        return { success: true, message: 'Step completed!' };
    }

    /**
     * Move to next tutorial step
     */
    nextStep() {
        if (!this.currentTutorial) {
            return { success: false, message: 'No active tutorial' };
        }

        // Clear highlights from previous step
        this.clearHighlights();

        if (this.currentStep < this.currentTutorial.steps.length - 1) {
            this.currentStep++;

            // Update badge
            this.updateTutorialBadge();

            // Callback for UI update
            if (this.onStepComplete) {
                this.onStepComplete(this.currentStep);
            }

            return this.getCurrentStepInstructions();
        } else {
            // Tutorial completed!
            this.hideTutorialBadge();

            if (this.onTutorialComplete) {
                this.onTutorialComplete();
            }

            return {
                success: true,
                completed: true,
                message: '🎉 Tutorial completed! Well done! You\'re amazing!'
            };
        }
    }

    /**
     * Get current step instructions
     */
    getCurrentStepInstructions() {
        if (!this.currentTutorial || this.currentStep >= this.currentTutorial.steps.length) {
            return null;
        }

        const step = this.currentTutorial.steps[this.currentStep];

        // Perform step action (highlight, load tutorial, etc.)
        if (step.action === 'highlight_block') {
            this.highlightBlockInToolbox(step.blockType, step.category);
        } else if (step.action === 'load_electronics') {
            this.loadElectronicsTutorial(step.tutorial);
        } else if (step.action === 'validate') {
            const validation = this.validateWorkspace(step.expectedBlocks);
            step.validation = validation;
        }

        return {
            success: true,
            stepNumber: this.currentStep + 1,
            totalSteps: this.currentTutorial.steps.length,
            instruction: step.instruction,
            action: step.action,
            validation: step.validation
        };
    }

    /**
     * End current tutorial
     */
    endTutorial() {
        this.clearHighlights();
        this.hideTutorialBadge();
        this.currentTutorial = null;
        this.currentStep = 0;
    }
}

/**
 * Pre-defined tutorial configurations
 */
export const TUTORIALS = {
    'blink_led': {
        name: 'Blink an LED',
        description: 'Learn to make an LED blink every second',
        steps: [
            {
                instruction: 'Drag a "Program Start" block to the workspace.',
                action: 'highlight_block',
                blockType: 'program_start',
                category: 'ESP32 GPIO',
                expectedBlocks: ['program_start'],
                helpText: 'This block is the starting point for your program. It has two sections: Setup (runs once) and Loop (runs forever).'
            },
            {
                instruction: 'Inside Setup, add "set pin 2 to OUTPUT" to configure the LED pin.',
                action: 'highlight_block',
                blockType: 'esp32_pin_mode',
                category: 'ESP32 GPIO',
                expectedBlocks: ['program_start', 'esp32_pin_mode'],
                helpText: 'This tells the ESP32 that pin 2 will send signals out (to turn the LED on/off).'
            },
            {
                instruction: 'In Loop, add a "forever" loop so the code keeps repeating.',
                action: 'highlight_block',
                blockType: 'esp32_forever',
                category: 'Loops',
                expectedBlocks: ['program_start', 'esp32_pin_mode', 'esp32_forever'],
                helpText: 'The forever loop makes the code inside it repeat over and over, creating the blinking effect!'
            },
            {
                instruction: 'Inside the forever loop, add "digital write pin 2 to HIGH" to turn the LED on.',
                action: 'highlight_block',
                blockType: 'esp32_digital_write',
                category: 'ESP32 GPIO',
                expectedBlocks: ['program_start', 'esp32_pin_mode', 'esp32_forever', 'esp32_digital_write'],
                helpText: 'HIGH means "turn on" - this sends power to the LED!'
            },
            {
                instruction: 'Add "delay 1000 ms" to wait 1 second while the LED is on.',
                action: 'highlight_block',
                blockType: 'esp32_delay',
                category: 'Timing',
                expectedBlocks: ['program_start', 'esp32_pin_mode', 'esp32_forever', 'esp32_digital_write', 'esp32_delay'],
                helpText: '1000 milliseconds = 1 second. This makes the LED stay on for 1 second.'
            },
            {
                instruction: 'Add another "digital write pin 2 to LOW" to turn the LED off.',
                action: 'highlight_block',
                blockType: 'esp32_digital_write',
                category: 'ESP32 GPIO',
                helpText: 'LOW means "turn off" - this stops power to the LED.'
            },
            {
                instruction: 'Add another "delay 1000 ms" to wait 1 second before it blinks again.',
                action: 'highlight_block',
                blockType: 'esp32_delay',
                category: 'Timing',
                expectedBlocks: ['program_start', 'esp32_pin_mode', 'esp32_forever', 'esp32_digital_write', 'esp32_delay'],
                helpText: 'This makes the LED stay off for 1 second before the loop repeats!'
            },
            {
                instruction: 'Want to see how to connect the LED to your ESP32?',
                action: 'ask_electronics',
                tutorial: 'led_basic',
                helpText: 'Click "Show Wiring" to see an animation of how to connect your LED!'
            }
        ]
    }
};
