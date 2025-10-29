'use client';

import { ChatHeader } from './chat-header';
import { ChatMessages } from './chat-messages';
import { ChatInput } from './chat-input';
import { Message, GroqModel } from '@/lib/types';

interface ChatProps {
    messages: Message[];
    isLoading: boolean;
    isStreaming: boolean;
    error: string | null;
    onSendMessage: (message: string) => void;
    onRetry?: () => void;
    selectedModel: GroqModel;
    availableModels: GroqModel[];
    onModelChange: (model: GroqModel) => void;
}

export function Chat({
    messages,
    isLoading,
    isStreaming,
    error,
    onSendMessage,
    onRetry,
    selectedModel,
    availableModels,
    onModelChange
}: ChatProps) {
    return (
        <div className="flex flex-col h-full">
            {/* Chat Header */}
            <ChatHeader
                selectedModel={selectedModel}
                availableModels={availableModels}
                onModelChange={onModelChange}
            />

            {/* Messages Area */}
            <div className="flex-1 overflow-hidden">
                <ChatMessages
                    messages={messages}
                    isLoading={isLoading}
                    isStreaming={isStreaming}
                    error={error}
                    onRetry={onRetry}
                />
            </div>

            {/* Input Area */}
            <ChatInput
                onSendMessage={onSendMessage}
                isDisabled={isLoading || isStreaming}
                isStreaming={isStreaming}
            />
        </div>
    );
}
