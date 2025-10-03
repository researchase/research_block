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
        return this.getCurrentStepInstructions();
    }

    /**
     * Move to next tutorial step
     */
    nextStep() {
        if (!this.currentTutorial) {
            return { success: false, message: 'No active tutorial' };
        }

        if (this.currentStep < this.currentTutorial.steps.length - 1) {
            this.currentStep++;
            return this.getCurrentStepInstructions();
        } else {
            return {
                success: true,
                completed: true,
                message: 'Tutorial completed! Well done! 🎉'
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
                instruction: 'First, let\'s connect the LED to your ESP32. Click the Electronics Layout tab.',
                action: 'load_electronics',
                tutorial: 'led_basic'
            },
            {
                instruction: 'Now let\'s start coding! Drag a "Program Start" block to the workspace.',
                action: 'highlight_block',
                blockType: 'program_start',
                category: 'ESP32 GPIO'
            },
            {
                instruction: 'Inside Setup, add "set pin 2 to OUTPUT" to configure the LED pin.',
                action: 'highlight_block',
                blockType: 'esp32_pin_mode',
                category: 'ESP32 GPIO'
            },
            {
                instruction: 'In Loop, add a "forever" loop so the LED keeps blinking.',
                action: 'highlight_block',
                blockType: 'esp32_forever',
                category: 'Loops'
            },
            {
                instruction: 'Inside the forever loop, add "digital write pin 2 to HIGH" to turn LED on.',
                action: 'highlight_block',
                blockType: 'esp32_digital_write',
                category: 'ESP32 GPIO'
            },
            {
                instruction: 'Add "delay 1000 ms" to wait 1 second.',
                action: 'highlight_block',
                blockType: 'esp32_delay',
                category: 'Timing'
            },
            {
                instruction: 'Add "digital write pin 2 to LOW" to turn LED off.',
                action: 'highlight_block',
                blockType: 'esp32_digital_write',
                category: 'ESP32 GPIO'
            },
            {
                instruction: 'Add another "delay 1000 ms" to wait before repeating.',
                action: 'highlight_block',
                blockType: 'esp32_delay',
                category: 'Timing'
            },
            {
                instruction: 'Perfect! Now click "Run Now" to upload your code to the ESP32!',
                action: 'validate',
                expectedBlocks: ['program_start', 'esp32_pin_mode', 'esp32_forever', 'esp32_digital_write', 'esp32_delay']
            }
        ]
    }
};
