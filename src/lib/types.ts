import type { ChatMessage, GroqModel } from './groq';
export type { ChatMessage, GroqModel };

// Extended message interface for frontend use
export interface Message extends ChatMessage {
    id: string;
    timestamp: Date;
    model?: GroqModel | null;
}

// Chat state interface
export interface ChatState {
    messages: Message[];
    selectedModel: GroqModel;
    isLoading: boolean;
    error: string | null;
    isStreaming: boolean;
    retryCount: number;
}

// Retry configuration
export interface RetryConfig {
    maxRetries: number;
    retryDelay: number;
    backoffMultiplier: number;
}

// Component prop interfaces
export interface ChatLayoutProps {
    initialMessages?: Message[];
    availableModels: GroqModel[];
}

export interface ChatHeaderProps {
    selectedModel: GroqModel | null;
    availableModels: GroqModel[];
    onModelChange: (model: GroqModel) => void;
    onToggleSidebar: () => void;
}

export interface ChatMessagesProps {
    messages: Message[];
    isLoading: boolean;
    isStreaming: boolean;
    error: string | null;
    onRetry?: () => void;
}

export interface ChatInputProps {
    onSendMessage: (message: string) => void;
    isDisabled: boolean;
    isStreaming: boolean;
}

// API interfaces
export interface ChatRequest {
    messages: ChatMessage[];
    model: GroqModel;
}

export interface ChatResponse {
    message: Message;
    success: boolean;
    error?: string;
}

export interface ErrorResponse {
    success: false;
    error: string;
    code?: string;
}