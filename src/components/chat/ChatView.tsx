'use client';

import { useState, useCallback, useEffect } from 'react';
import { Sidebar } from './sidebar';
import { Chat } from './Chat';
import { Message } from '@/lib/types';
import { GroqModel } from '@/lib/groq';
import { exportToCsv } from '@/lib/utils';
import { ConfirmationDialog } from '../ui/confirmation-dialog';

interface ChatHistoryItem {
    id: string;
    title: string;
    lastMessage: string;
    timestamp: Date;
    messages: Message[];
}

export function ChatView() {
    // State management
    const [isCollapsed, setIsCollapsed] = useState(false);
    const [chatHistory, setChatHistory] = useState<ChatHistoryItem[]>([]);
    const [currentChatId, setCurrentChatId] = useState<string | undefined>();
    const [currentMessages, setCurrentMessages] = useState<Message[]>([]);
    const [availableModels, setAvailableModels] = useState<GroqModel[]>([]);
    const [selectedModel, setSelectedModel] = useState<GroqModel | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [isStreaming, setIsStreaming] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isDeleteConfirmationOpen, setIsDeleteConfirmationOpen] = useState(false);
    const [chatToDelete, setChatToDelete] = useState<string | null>(null);

    useEffect(() => {
        const handleResize = () => {
            if (window.innerWidth < 768) {
                setIsCollapsed(true);
            } else {
                setIsCollapsed(false);
            }
        };
        handleResize();
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    useEffect(() => {
        const fetchModels = async () => {
            try {
                const response = await fetch('/api/models');
                if (!response.ok) {
                    throw new Error('Failed to fetch models');
                }
                const models = await response.json();
                setAvailableModels(models);
                setSelectedModel(models[0] || null);
            } catch (error) {
                console.error('Failed to fetch models:', error);
                setError('Failed to load AI models. Please try again later.');
            }
        };
        fetchModels();
    }, []);

    // Load chat history from localStorage on mount
    useEffect(() => {
        try {
            const savedHistory = localStorage.getItem('chat-history');
            if (savedHistory) {
                const parsedHistory: ChatHistoryItem[] = JSON.parse(savedHistory);
                // Convert timestamp strings back to Date objects
                const restoredHistory = parsedHistory.map(chat => ({
                    ...chat,
                    timestamp: new Date(chat.timestamp),
                    messages: chat.messages.map(msg => ({
                        ...msg,
                        timestamp: new Date(msg.timestamp)
                    }))
                }));
                setChatHistory(restoredHistory);
            }
        } catch (error) {
            // Silently fail on loading history error
        }
    }, []);

    // Save chat history to localStorage whenever it changes
    useEffect(() => {
        try {
            localStorage.setItem('chat-history', JSON.stringify(chatHistory));
        } catch (error) {
            // Silently fail on saving history error
        }
    }, [chatHistory]);

    // Create a new chat
    const handleNewChat = useCallback(() => {
        setCurrentChatId(undefined);
        setCurrentMessages([]);
        setError(null);
        setIsLoading(false);
        setIsStreaming(false);
    }, []);

    // Delete a chat from history
    const handleDeleteChat = useCallback((chatId: string) => {
        setChatToDelete(chatId);
        setIsDeleteConfirmationOpen(true);
    }, []);

    // Export a chat to CSV
    const handleExportChat = useCallback((chatId: string) => {
        const chat = chatHistory.find(c => c.id === chatId);
        if (chat) {
            exportToCsv(`${chat.title}.csv`, chat.messages);
        }
    }, [chatHistory]);

    const handleConfirmDelete = useCallback(() => {
        if (chatToDelete) {
            setChatHistory(prev => prev.filter(chat => chat.id !== chatToDelete));
            if (currentChatId === chatToDelete) {
                handleNewChat();
            }
        }
        setIsDeleteConfirmationOpen(false);
        setChatToDelete(null);
    }, [chatToDelete, currentChatId, handleNewChat]);

    // Clear all chats
    const handleClearChats = useCallback(() => {
        setChatHistory([]);
        setCurrentChatId(undefined);
        setCurrentMessages([]);
        setError(null);
        setIsLoading(false);
        setIsStreaming(false);
        localStorage.removeItem('chat-history');
    }, []);

    // Select a chat from history
    const handleSelectChat = useCallback((chatId: string) => {
        const chat = chatHistory.find(c => c.id === chatId);
        if (chat) {
            setCurrentChatId(chatId);
            setCurrentMessages(chat.messages);
            setError(null);
            setIsLoading(false);
            setIsStreaming(false);
        }
    }, [chatHistory]);

    // Send a message
    const handleSendMessage = useCallback(async (content: string) => {
        if (!content.trim() || isLoading || isStreaming) return;

        // Create user message
        const userMessage: Message = {
            id: `user-${Date.now()}`,
            role: 'user',
            content: content.trim(),
            timestamp: new Date(),
            model: selectedModel,
        };

        // If this is a new chat, create it
        let chatId = currentChatId;
        if (!chatId) {
            chatId = `chat-${Date.now()}`;
            setCurrentChatId(chatId);
        }

        // Add user message to current messages
        const updatedMessages = [...currentMessages, userMessage];
        setCurrentMessages(updatedMessages);
        setIsLoading(true);
        setIsStreaming(false);
        setError(null);

        try {
            // Prepare messages for API call
            const messagesForAPI = updatedMessages.map(msg => ({
                role: msg.role,
                content: msg.content,
            }));

            // Call the chat API
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    messages: messagesForAPI,
                    model: selectedModel?.id,
                    maxTokens: selectedModel?.context_window,
                }),
            });

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`HTTP ${response.status}: ${errorText}`);
            }

            // Handle streaming response
            const reader = response.body?.getReader();
            if (!reader) {
                throw new Error('No response body received');
            }

            // Create AI message placeholder
            const aiMessageId = `ai-${Date.now()}`;
            let aiContent = '';

            const aiMessage: Message = {
                id: aiMessageId,
                role: 'assistant',
                content: '',
                timestamp: new Date(),
                model: selectedModel,
            };

            const messagesWithAI = [...updatedMessages, aiMessage];
            setCurrentMessages(messagesWithAI);
            setIsStreaming(true);

            // Process streaming response
            const decoder = new TextDecoder();
            let done = false;

            while (!done) {
                const { value, done: readerDone } = await reader.read();
                done = readerDone;

                if (value) {
                    const chunk = decoder.decode(value, { stream: true });
                    const lines = chunk.split('\n');

                    for (const line of lines) {
                        if (line.startsWith('data: ')) {
                            const data = line.slice(6);
                            if (data === '[DONE]') {
                                done = true;
                                break;
                            }

                            try {
                                const parsed = JSON.parse(data);
                                if (parsed.error) {
                                    throw new Error(parsed.error);
                                }
                                if (parsed.content) {
                                    aiContent += parsed.content;

                                    // Update AI message content
                                    setCurrentMessages(prev =>
                                        prev.map(msg =>
                                            msg.id === aiMessageId
                                                ? { ...msg, content: aiContent }
                                                : msg
                                        )
                                    );
                                }
                            } catch (e) {
                                // Ignore JSON parsing errors for partial chunks
                            }
                        }
                    }
                }
            }

            // Update chat history
            const finalMessages = [...updatedMessages, { ...aiMessage, content: aiContent }];

            let chatTitle = 'New Chat';
            if (updatedMessages.length === 1) { // Only generate title for the first message
                try {
                    const titleResponse = await fetch('/api/generate-title', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ userMessage: `Generate a Chat Title based on users First Prompt. User's first Prompt: ${userMessage.content}` }),
                    });
                    if (titleResponse.ok) {
                        const { title } = await titleResponse.json();
                        chatTitle = title;
                    }
                } catch (e) {
                    console.error('Failed to generate title:', e);
                }
            }

            setChatHistory(prev => {
                const existingChatIndex = prev.findIndex(c => c.id === chatId);
                const updatedChat: ChatHistoryItem = {
                    id: chatId!,
                    title: existingChatIndex >= 0 ? prev[existingChatIndex].title : chatTitle,
                    lastMessage: aiContent || 'AI response',
                    timestamp: new Date(),
                    messages: finalMessages,
                };

                if (existingChatIndex >= 0) {
                    // Update existing chat
                    const newHistory = [...prev];
                    newHistory[existingChatIndex] = updatedChat;
                    return newHistory;
                }
                else {
                    // Add new chat
                    return [updatedChat, ...prev];
                }
            });

            setCurrentMessages(finalMessages);

        } catch (error) {
            console.error('Chat API error:', error);
            setError(error instanceof Error ? error.message : 'An unexpected error occurred');
        } finally {
            setIsLoading(false);
            setIsStreaming(false);
        }
    }, [currentChatId, currentMessages, selectedModel, isLoading, isStreaming]);

    // Retry last message
    const handleRetry = useCallback(() => {
        if (currentMessages.length > 0) {
            const lastUserMessage = [...currentMessages].reverse().find(msg => msg.role === 'user');
            if (lastUserMessage) {
                // Remove the last AI message if it exists and retry
                const messagesWithoutLastAI = currentMessages.filter(msg =>
                    !(msg.role === 'assistant' && msg.timestamp > lastUserMessage.timestamp)
                );
                setCurrentMessages(messagesWithoutLastAI);
                handleSendMessage(lastUserMessage.content);
            }
        }
    }, [currentMessages, handleSendMessage]);

    return (
        <main className="main-container">
            {/* Sidebar */}
            <Sidebar
                isCollapsed={isCollapsed}
                onToggleCollapse={() => setIsCollapsed(!isCollapsed)}
                onNewChat={handleNewChat}
                onClearChats={handleClearChats}
                chatHistory={chatHistory}
                currentChatId={currentChatId}
                onSelectChat={handleSelectChat}
                onDeleteChat={handleDeleteChat}
                onExportChat={handleExportChat}
            />

            {/* Main Chat Area */}
            <div className="flex-1 flex flex-col">
                <Chat
                    messages={currentMessages}
                    isLoading={isLoading}
                    isStreaming={isStreaming}
                    error={error}
                    onSendMessage={handleSendMessage}
                    onRetry={handleRetry}
                    selectedModel={selectedModel}
                    availableModels={availableModels}
                    onModelChange={setSelectedModel}
                    onToggleSidebar={() => setIsCollapsed(!isCollapsed)}
                />
            </div>
            <ConfirmationDialog
                isOpen={isDeleteConfirmationOpen}
                onClose={() => setIsDeleteConfirmationOpen(false)}
                onConfirm={handleConfirmDelete}
                title="Delete Chat"
                description="Are you sure you want to delete this chat? This action cannot be undone."
            />
        </main>
    );
}
