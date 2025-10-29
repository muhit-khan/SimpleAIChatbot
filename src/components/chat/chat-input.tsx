'use client';

import { useState, useRef, KeyboardEvent } from 'react';
import { ChatInputProps } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Send } from 'lucide-react';
import { cn } from '@/lib/utils';

export function ChatInput({ onSendMessage, isDisabled, isStreaming }: ChatInputProps) {
    const [message, setMessage] = useState('');
    const inputRef = useRef<HTMLInputElement>(null);

    // Handle form submission
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        handleSendMessage();
    };

    // Handle sending message
    const handleSendMessage = () => {
        const trimmedMessage = message.trim();

        // Validate message content
        if (!trimmedMessage || isDisabled) {
            return;
        }

        // Sanitize message (basic XSS prevention)
        const sanitizedMessage = trimmedMessage
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#x27;')
            .replace(/\//g, '&#x2F;');

        // Send the message
        onSendMessage(sanitizedMessage);

        // Clear input and focus
        setMessage('');
        inputRef.current?.focus();
    };

    // Handle Enter key submission
    const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSendMessage();
        }
    };

    // Handle input change with validation
    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;

        // Limit message length (reasonable limit for chat)
        if (value.length <= 4000) {
            setMessage(value);
        }
    };

    return (
        <div className="chat-input-area floating-glass">
            <form onSubmit={handleSubmit} className="flex space-x-1 items-center">
                <div className="flex-1">
                    <Input
                        ref={inputRef}
                        type="text"
                        placeholder={
                            isStreaming
                                ? "CosmicBOT is responding..."
                                : isDisabled
                                    ? "CosmicBOT is thinking..."
                                    : "Message CosmicBOT..."
                        }
                        value={message}
                        onChange={handleInputChange}
                        onKeyDown={handleKeyDown}
                        disabled={isDisabled}
                        className="w-full h-full bg-transparent border-none focus:ring-0 focus:outline-none text-lg"
                        autoComplete="off"
                        autoFocus
                    />
                </div>
                <Button
                    type="submit"
                    disabled={isDisabled || !message.trim()}
                    size="icon"
                    className={cn(
                        "shrink-0 transition-all duration-200 rounded-full bg-primary hover:bg-primary/80 w-12 h-12",
                        isStreaming && "animate-pulse"
                    )}
                >
                    <Send className={cn(
                        "h-6 w-6 transition-transform duration-200",
                        isStreaming && "scale-90 opacity-50"
                    )} />
                    <span className="sr-only">
                        {isStreaming ? "AI is responding" : "Send message"}
                    </span>
                </Button>
            </form>
        </div>
    );
}