import { NextRequest, NextResponse } from 'next/server';
import {
    createStreamingChatCompletion,
    processStreamingResponse,
    ChatMessage,
    GroqModel,
    validateModel,
    GroqAPIError,
    GroqRateLimitError
} from '@/lib/groq';
import { saveChatExchange } from '@/lib/db';

// Request interface for type safety
interface ChatRequest {
    messages: ChatMessage[];
    model: string;
    maxTokens?: number;
}

// Response interface for error handling
interface ErrorResponse {
    success: false;
    error: string;
    code?: string;
}

// Utility function to validate and sanitize request data
function validateChatRequest(body: any): ChatRequest {
    // Check if body exists
    if (!body) {
        throw new Error('Request body is required');
    }

    // Validate messages array
    if (!Array.isArray(body.messages)) {
        throw new Error('Messages must be an array');
    }

    if (body.messages.length === 0) {
        throw new Error('Messages array cannot be empty');
    }

    // Validate each message
    const validatedMessages: ChatMessage[] = body.messages.map((msg: any, index: number) => {
        if (!msg || typeof msg !== 'object') {
            throw new Error(`Message at index ${index} must be an object`);
        }

        if (!msg.role || !['user', 'assistant', 'system'].includes(msg.role)) {
            throw new Error(`Message at index ${index} must have a valid role (user, assistant, or system)`);
        }

        if (!msg.content || typeof msg.content !== 'string') {
            throw new Error(`Message at index ${index} must have content as a string`);
        }

        // Sanitize content - trim whitespace and limit length
        const sanitizedContent = msg.content.trim();
        if (sanitizedContent.length === 0) {
            throw new Error(`Message at index ${index} cannot be empty after trimming`);
        }

        if (sanitizedContent.length > 10000) {
            throw new Error(`Message at index ${index} is too long (max 10000 characters)`);
        }

        return {
            role: msg.role,
            content: sanitizedContent
        };
    });

    // Validate model
    if (!body.model || typeof body.model !== 'string') {
        throw new Error('Model must be specified as a string');
    }

    return {
        messages: validatedMessages,
        model: body.model.trim()
    };
}

// Utility function to create error response
function createErrorResponse(error: string, code?: string, status: number = 400): NextResponse<ErrorResponse> {
    return NextResponse.json(
        {
            success: false,
            error,
            code
        },
        { status }
    );
}

// Main POST handler for chat endpoint
export async function POST(request: NextRequest) {
    try {
        // Parse request body
        let body;
        try {
            body = await request.json();
        } catch (error) {
            return createErrorResponse('Invalid JSON in request body', 'INVALID_JSON');
        }

        // Validate and sanitize request
        let validatedRequest: ChatRequest;
        try {
            validatedRequest = validateChatRequest(body);
        } catch (error) {
            return createErrorResponse(
                error instanceof Error ? error.message : 'Invalid request format',
                'VALIDATION_ERROR'
            );
        }

        // Validate model
        let validatedModel: GroqModel;
        try {
            validatedModel = validateModel(validatedRequest.model);
        } catch (error) {
            return createErrorResponse(
                error instanceof Error ? error.message : 'Invalid model',
                'INVALID_MODEL'
            );
        }

        // Get the user's message (last message should be from user)
        const userMessage = validatedRequest.messages[validatedRequest.messages.length - 1];
        if (userMessage.role !== 'user') {
            return createErrorResponse(
                'Last message must be from user',
                'INVALID_MESSAGE_ORDER'
            );
        }

        // Create streaming response
        let streamResponse;
        try {
            const systemMessage: ChatMessage = {
                role: 'system',
                content: 'You are "Cosmic AI," a helpful assistant developed by MUHIT KHAN. Developer contact: muhit.dev@gmail.com, website: muhit-khan.com, LinkedIn: linkedin.com/in/muhit-khan.'
            };

            const messagesWithSystemPrompt = [systemMessage, ...validatedRequest.messages];

            streamResponse = await createStreamingChatCompletion(
                messagesWithSystemPrompt,
                validatedModel,
                {
                    maxTokens: validatedRequest.maxTokens || 1024,
                    temperature: 0.7
                }
            );
        } catch (error) {
            // Handle Groq API specific errors
            if (error instanceof GroqRateLimitError) {
                return createErrorResponse(
                    'Rate limit exceeded. Please try again later.',
                    'RATE_LIMIT_EXCEEDED',
                    429
                );
            }

            if (error instanceof GroqAPIError) {
                return createErrorResponse(
                    `AI service error: ${error.message}`,
                    error.code || 'API_ERROR',
                    error.statusCode || 500
                );
            }

            // Handle other errors
            console.error('Groq API call failed:', error);
            return createErrorResponse(
                'Failed to generate AI response',
                'AI_SERVICE_ERROR',
                500
            );
        }

        // Create readable stream for response
        const encoder = new TextEncoder();
        let fullAiResponse = '';

        const readableStream = new ReadableStream({
            async start(controller) {
                try {
                    // Process streaming response
                    for await (const chunk of processStreamingResponse(streamResponse as any)) {
                        fullAiResponse += chunk;

                        // Send chunk to client
                        const data = JSON.stringify({
                            content: chunk
                        });
                        controller.enqueue(encoder.encode(`data: ${data}\n\n`));
                    }

                    // Send completion signal
                    controller.enqueue(encoder.encode(`data: [DONE]\n\n`));

                    // Save to database (don't block the response)
                    saveChatExchange(userMessage.content, fullAiResponse, validatedModel)
                        .catch(error => {
                            console.error('Failed to save chat exchange to database:', error);
                            // Don't throw error here as the response has already been sent
                        });

                    controller.close();
                } catch (error) {
                    console.error('Streaming error:', error);

                    // Send error to client
                    const errorData = JSON.stringify({
                        error: 'Streaming failed'
                    });
                    controller.enqueue(encoder.encode(`data: ${errorData}\n\n`));
                    controller.close();
                }
            }
        });

        // Return streaming response
        return new NextResponse(readableStream, {
            headers: {
                'Content-Type': 'text/event-stream',
                'Cache-Control': 'no-cache',
                'Connection': 'keep-alive',
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Methods': 'POST',
                'Access-Control-Allow-Headers': 'Content-Type',
            },
        });

    } catch (error) {
        // Handle unexpected errors
        console.error('Unexpected error in chat API:', error);
        return createErrorResponse(
            'Internal server error',
            'INTERNAL_ERROR',
            500
        );
    }
}

// Handle OPTIONS request for CORS
export async function OPTIONS() {
    return new NextResponse(null, {
        status: 200,
        headers: {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type',
        },
    });
}