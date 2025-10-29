import Groq from 'groq-sdk';

// Lazy initialization of Groq client
let groq: Groq | null = null;

function getGroqClient(): Groq {
    if (!groq) {
        const apiKey = process.env.GROQ_API_KEY;
        if (!apiKey) {
            throw new GroqAPIError('GROQ_API_KEY environment variable is missing or empty');
        }
        groq = new Groq({
            apiKey: apiKey,
        });
    }
    return groq;
}

export type GroqModel = {
    id: string;
    context_window: number;
};

// Utility function to get available models
export async function getAvailableModels(): Promise<GroqModel[]> {
    try {
        const groqClient = getGroqClient();
        const models = await groqClient.models.list();
        return models.data.map((model: any) => ({
            id: model.id,
            context_window: model.context_window,
        }));
    } catch (error) {
        console.error('Failed to fetch available models from Groq:', error);
        // Fallback to a default list if fetching fails
        return [
            { id: 'llama-3.3-70b-versatile', context_window: 65536 },
            { id: 'llama-3.1-70b-versatile', context_window: 65536 },
            { id: 'llama-3.1-8b-instant', context_window: 65536 },
            { id: 'mixtral-8x7b-32768', context_window: 32768 },
            { id: 'gemma2-9b-it', context_window: 32768 },
        ];
    }
}

// Message interface for chat completions
export interface ChatMessage {
    role: 'user' | 'assistant' | 'system';
    content: string;
}

// Error types for better error handling
export class GroqAPIError extends Error {
    constructor(
        message: string,
        public statusCode?: number,
        public code?: string
    ) {
        super(message);
        this.name = 'GroqAPIError';
    }
}

export class GroqRateLimitError extends GroqAPIError {
    constructor(message: string = 'Rate limit exceeded') {
        super(message, 429, 'RATE_LIMIT_EXCEEDED');
        this.name = 'GroqRateLimitError';
    }
}

// Utility function to format messages for Groq API
export function formatMessagesForGroq(messages: ChatMessage[]): ChatMessage[] {
    // Ensure messages are properly formatted and sanitized
    return messages.map(message => ({
        role: message.role,
        content: message.content.trim(),
    }));
}

// Utility function to validate model selection
export function validateModel(model: string): string {
    // This function can't synchronously validate anymore.
    // A better approach would be to validate against a cached list of models.
    return model;
}

// Main chat completion function with streaming support
export async function createChatCompletion(
    messages: ChatMessage[],
    model: GroqModel = 'llama-3.3-70b-versatile',
    options: {
        stream?: boolean;
        maxTokens?: number;
        temperature?: number;
    } = {}
) {
    try {
        // Validate inputs
        if (!messages || messages.length === 0) {
            throw new Error('Messages array cannot be empty');
        }

        // Get Groq client (this will validate API key)
        const groqClient = getGroqClient();

        // Format and validate messages
        const formattedMessages = formatMessagesForGroq(messages);
        const validatedModel = validateModel(model);

        // Prepare request parameters
        const requestParams = {
            messages: formattedMessages,
            model: validatedModel,
            max_tokens: options.maxTokens || 1024,
            temperature: options.temperature || 0.7,
            stream: options.stream || false,
        };

        // Make API call to Groq
        const completion = await groqClient.chat.completions.create(requestParams);

        return completion;
    } catch (error) {
        // Handle different types of errors
        if (error instanceof Groq.APIError) {
            // Handle rate limiting
            if (error.status === 429) {
                throw new GroqRateLimitError('Rate limit exceeded. Please try again later.');
            }

            // Handle other API errors
            throw new GroqAPIError(
                `Groq API error: ${error.message}`,
                error.status,
                'API_ERROR'
            );
        }

        // Handle network or other errors
        if (error instanceof Error) {
            throw new GroqAPIError(`Request failed: ${error.message}`);
        }

        // Handle unknown errors
        throw new GroqAPIError('An unknown error occurred while calling Groq API');
    }
}

// Streaming chat completion function
export async function createStreamingChatCompletion(
    messages: ChatMessage[],
    model: GroqModel = 'llama-3.3-70b-versatile',
    options: {
        maxTokens?: number;
        temperature?: number;
    } = {}
) {
    return createChatCompletion(messages, model, {
        ...options,
        stream: true,
    });
}

// Utility function to extract content from streaming response
export async function* processStreamingResponse(
    stream: AsyncIterable<any>
): AsyncGenerator<string, void, unknown> {
    try {
        for await (const chunk of stream) {
            const content = chunk.choices?.[0]?.delta?.content;
            if (content) {
                yield content;
            }
        }
    } catch (error) {
        if (error instanceof Error) {
            throw new GroqAPIError(`Streaming error: ${error.message}`);
        }
        throw new GroqAPIError('Unknown streaming error occurred');
    }
}

// Utility function to check if API key is configured
export function isGroqConfigured(): boolean {
    return !!process.env.GROQ_API_KEY;
}