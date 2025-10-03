/**
 * Simple Express proxy server for Anthropic API
 * This avoids CORS issues when calling the API from the browser
 */

import express from 'express';
import cors from 'cors';

const app = express();
const PORT = 3001;

// Enable CORS for all origins (you can restrict this in production)
app.use(cors());
app.use(express.json());

// Proxy endpoint for Anthropic API
app.post('/api/chat', async (req, res) => {
    try {
        const { apiKey, messages, system, tools } = req.body;

        if (!apiKey) {
            return res.status(400).json({ error: 'API key is required' });
        }

        const requestBody = {
            model: 'claude-3-5-sonnet-20241022',
            max_tokens: 2048,
            system: system,
            messages: messages
        };

        // Add tools if provided
        if (tools && tools.length > 0) {
            requestBody.tools = tools;
        }

        const response = await fetch('https://api.anthropic.com/v1/messages', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-api-key': apiKey,
                'anthropic-version': '2023-06-01'
            },
            body: JSON.stringify(requestBody)
        });

        if (!response.ok) {
            const error = await response.json();
            return res.status(response.status).json(error);
        }

        const data = await response.json();
        res.json(data);
    } catch (error) {
        console.error('Proxy error:', error);
        res.status(500).json({ error: 'Internal server error', message: error.message });
    }
});

app.listen(PORT, () => {
    console.log(`🚀 API Proxy server running on http://localhost:${PORT}`);
    console.log(`   Frontend should connect to: http://localhost:${PORT}/api/chat`);
});
