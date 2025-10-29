import Image from 'next/image';
import { useState } from 'react';
import { Plus, Trash2, MessageSquare, ChevronLeft, User, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface ChatHistoryItem {
    id: string;
    title: string;
    lastMessage: string;
    timestamp: Date;
}

interface SidebarProps {
    isCollapsed: boolean;
    onToggleCollapse: () => void;
    onNewChat: () => void;
    onClearChats: () => void;
    chatHistory: ChatHistoryItem[];
    currentChatId?: string;
    onSelectChat: (chatId: string) => void;
    onDeleteChat: (chatId: string) => void;
    onExportChat: (chatId: string) => void;
}

export function Sidebar({
    isCollapsed,
    onToggleCollapse,
    onNewChat,
    onClearChats,
    chatHistory,
    currentChatId,
    onSelectChat,
    onDeleteChat,
    onExportChat
}: SidebarProps) {
    const [showUserMenu, setShowUserMenu] = useState(false);

    const formatTimestamp = (timestamp: Date) => {
        const now = new Date();
        const diff = now.getTime() - timestamp.getTime();
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));

        if (days === 0) return 'Today';
        if (days === 1) return 'Yesterday';
        if (days < 7) return `${days} days ago`;
        return timestamp.toLocaleDateString();
    };

    if (isCollapsed) {
        return (
            <div className="w-16 flex flex-col items-center py-4 space-y-4 border-r border-border">
                <Button
                    variant="ghost"
                    size="icon"
                    onClick={onToggleCollapse}
                    className="text-sidebar-foreground hover:bg-accent"
                >
                    <Image src="/logo.png" alt="CosmicBOT" width={32} height={32} />
                </Button>
                <Button
                    variant="ghost"
                    size="icon"
                    onClick={onNewChat}
                    className="text-sidebar-foreground hover:bg-accent"
                >
                    <Plus className="h-5 w-5" />
                </Button>
                <Button
                    variant="ghost"
                    size="icon"
                    onClick={onClearChats}
                    className="text-sidebar-foreground hover:bg-accent"
                >
                    <Trash2 className="h-4 w-4" />
                </Button>
            </div>
        );
    }

    return (
        <div className="sidebar">
            {/* Header Section */}
            <div className="p-4 sidebar-header">
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center space-x-2">
                        <Image src="/logo.png" alt="CosmicBOT" width={32} height={32} />
                        <h1 className="text-xl font-semibold text-sidebar-foreground">CosmicBOT</h1>
                    </div>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={onToggleCollapse}
                        className="text-sidebar-foreground hover:bg-accent"
                    >
                        <ChevronLeft className="h-5 w-5" />
                    </Button>
                </div>

                <div className="flex items-center space-x-2">
                    <Button
                        onClick={onNewChat}
                        className="flex-1 bg-primary hover:bg-primary/80 text-primary-foreground"
                        size="sm"
                    >
                        <Plus className="h-4 w-4 mr-2" />
                        New Chat
                    </Button>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={onClearChats}
                        className="text-sidebar-foreground hover:bg-accent"
                    >
                        <Trash2 className="h-4 w-4" />
                    </Button>
                </div>
            </div>

            {/* Chat List Section */}
            <div className="flex-1 overflow-y-auto p-2">
                {chatHistory.length === 0 ? (
                    <div className="text-center text-muted-foreground py-8">
                        <MessageSquare className="h-8 w-8 mx-auto mb-2 opacity-50" />
                        <p className="text-sm">No conversations yet</p>
                    </div>
                ) : (
                    <div className="space-y-1">
                        {chatHistory.map((chat) => (
                            <button
                                key={chat.id}
                                onClick={() => onSelectChat(chat.id)}
                                className={cn(
                                    "w-full text-left p-3 rounded-lg transition-colors",
                                    "hover:bg-accent group",
                                    currentChatId === chat.id
                                        ? "bg-accent"
                                        : ""
                                )}
                            >
                                <div className="flex items-start space-x-3">
                                    <MessageSquare className="h-4 w-4 mt-1 text-muted-foreground flex-shrink-0" />
                                    <div className="flex-1 min-w-0">
                                        <h3 className="text-sm font-medium text-sidebar-foreground">
                                            {chat.title}
                                        </h3>
                                        <p className="text-xs text-muted-foreground truncate mt-1">
                                            {chat.lastMessage}
                                        </p>
                                        <p className="text-xs text-muted-foreground mt-1">
                                            {formatTimestamp(chat.timestamp)}
                                        </p>
                                    </div>
                                    <div className={cn(
                                        "flex items-center space-x-1 transition-opacity",
                                        currentChatId === chat.id ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                                    )}>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-7 w-7"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                onDeleteChat(chat.id);
                                            }}
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-7 w-7"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                onExportChat(chat.id);
                                            }}
                                        >
                                            <Download className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </div>
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {/* Footer Section - User Profile */}
            <div className="p-4">
                <div className="relative">
                    <button
                        onClick={() => setShowUserMenu(!showUserMenu)}
                        className="w-full flex items-center space-x-3 p-2 rounded-lg hover:bg-accent transition-colors"
                    >
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-600 to-blue-500 flex items-center justify-center">
                            <User className="h-4 w-4 text-white" />
                        </div>
                        <div className="flex-1 text-left">
                            <p className="text-sm font-medium text-sidebar-foreground">Guest</p>
                            <p className="text-xs text-muted-foreground">Free Plan</p>
                        </div>
                    </button>

                    {showUserMenu && (
                        <div className="absolute bottom-full left-0 right-0 mb-2 bg-popover border border-border rounded-lg shadow-lg py-1 glassmorphism">
                            <button className="w-full text-left px-3 py-2 text-sm hover:bg-accent text-popover-foreground">
                                Settings
                            </button>
                            <button className="w-full text-left px-3 py-2 text-sm hover:bg-accent text-popover-foreground">
                                Help & Support
                            </button>
                            <hr className="my-1 border-border" />
                            <button className="w-full text-left px-3 py-2 text-sm hover:bg-accent text-destructive">
                                Sign Out
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}