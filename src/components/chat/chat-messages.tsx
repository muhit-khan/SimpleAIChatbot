import Image from 'next/image';
import { useEffect, useRef } from 'react';
import { ChatMessagesProps, Message } from '@/lib/types';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';

// Individual message component
function MessageBubble({ message }: { message: Message }) {
    const isUser = message.role === 'user';

    return (
        <div className={cn(
            "flex w-full mb-6 items-start",
            isUser ? "justify-end" : "justify-start"
        )}>
            {!isUser && (
                <Image src="/logo.png" alt="CosmicBOT" width={24} height={24} className="mr-4" />
            )}
            <div className={cn(
                "max-w-[80%] rounded-lg px-4 py-3 break-words floating-glass",
                isUser
                    ? "message-bubble-user text-primary-foreground"
                    : "message-bubble-assistant"
            )}>
                <div className="whitespace-pre-wrap">{message.content}</div>
                <div className={cn(
                    "text-xs mt-2 opacity-70",
                    isUser ? "text-primary-foreground/70" : "text-muted-foreground"
                )}>
                    {message.timestamp.toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit'
                    })}
                    {message.model && !isUser && (
                        <span className="ml-2">• {message.model.id}</span>
                    )}
                </div>
            </div>
        </div>
    );
}

// Enhanced loading indicator component
function LoadingIndicator({ isStreaming }: { isStreaming: boolean }) {
    return (
        <div className="flex justify-start w-full mb-4 items-start">
            <Image src="/logo.png" alt="CosmicBOT" width={24} height={24} className="mr-4 animate-logo-spin" />
            <div className="max-w-[80%] rounded-lg px-4 py-2 floating-glass">
                <div className="flex items-center space-x-2">
                    <div className="flex space-x-1">
                        <div className="w-2 h-2 bg-muted-foreground/50 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                        <div className="w-2 h-2 bg-muted-foreground/50 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                        <div className="w-2 h-2 bg-muted-foreground/50 rounded-full animate-bounce"></div>
                    </div>
                    <span className="text-sm text-muted-foreground">
                        {isStreaming ? 'CosmicBOT is responding...' : 'CosmicBOT is thinking...'}
                    </span>
                </div>
            </div>
        </div>
    );
}

// Error message component with retry option
function ErrorMessage({ error, onRetry }: { error: string; onRetry?: () => void }) {
    return (
        <div className="flex justify-start w-full mb-4">
            <div className="max-w-[80%] rounded-lg px-4 py-2 bg-destructive/20 border border-destructive/30 mr-12 glassmorphism">
                <div className="flex items-start space-x-2">
                    <div className="text-destructive text-sm">⚠️</div>
                    <div className="flex-1">
                        <p className="text-sm text-destructive mb-2">{error}</p>
                        {onRetry && (
                            <button
                                onClick={onRetry}
                                className="text-xs bg-destructive text-destructive-foreground px-2 py-1 rounded hover:bg-destructive/90 transition-colors"
                            >
                                Retry
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

// Welcome message component
function WelcomeMessage() {
    return (
        <div className="flex justify-center items-center h-full">
            <div className="text-center space-y-4 max-w-md glassmorphism p-8 rounded-lg flex-col justify-center items-center">
                <Image src="/logo.png" alt="CosmicBOT" width={48} height={48} className="mx-auto" />
                <h2 className="text-2xl font-semibold text-foreground">
                    Welcome to CosmicBOT
                </h2>
                <p className="text-muted-foreground">
                    Start a conversation with the cosmos. Choose your preferred model from the dropdown above and begin your journey!
                </p>
            </div>
        </div>
    );
}

export function ChatMessages({ messages, isLoading, isStreaming, error, onRetry }: ChatMessagesProps) {
    const scrollAreaRef = useRef<HTMLDivElement>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    // Auto-scroll to bottom when new messages are added or streaming updates
    useEffect(() => {
        const scrollToBottom = () => {
            if (messagesEndRef.current) {
                messagesEndRef.current.scrollIntoView({
                    behavior: isStreaming ? 'auto' : 'smooth', // Instant scroll during streaming for better UX
                    block: 'end'
                });
            }
        };

        // Small delay to ensure DOM is updated, shorter delay for streaming
        const timeoutId = setTimeout(scrollToBottom, isStreaming ? 50 : 100);

        return () => clearTimeout(timeoutId);
    }, [messages, isLoading, isStreaming]);

    // Throttled scroll during streaming to improve performance
    useEffect(() => {
        if (isStreaming && messagesEndRef.current) {
            const throttledScroll = () => {
                messagesEndRef.current?.scrollIntoView({ behavior: 'auto', block: 'end' });
            };

            const timeoutId = setTimeout(throttledScroll, 200);
            return () => clearTimeout(timeoutId);
        }
    }, [messages.length > 0 ? messages[messages.length - 1]?.content : '', isStreaming]);

    // Show welcome message if no messages
    if (messages.length === 0 && !isLoading) {
        return <WelcomeMessage />;
    }

    return (
        <ScrollArea className="h-full" ref={scrollAreaRef}>
            <div className="p-4 space-y-0">
                {messages.map((message) => (
                    <MessageBubble key={message.id} message={message} />
                ))}

                {/* Loading indicator */}
                {isLoading && <LoadingIndicator isStreaming={isStreaming} />}

                {/* Error message with retry option */}
                {error && !isLoading && (
                    <ErrorMessage error={error} onRetry={onRetry} />
                )}

                {/* Invisible element to scroll to */}
                <div ref={messagesEndRef} />
            </div>
        </ScrollArea>
    );
}