'use client';

import { ChatHeaderProps } from '@/lib/types';
import { Menu } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';

// Model display names for better UX
const MODEL_DISPLAY_NAMES: Record<string, string> = {
    'llama-3.3-70b-versatile': 'Llama 3.3 70B (Versatile)',
    'llama-3.1-70b-versatile': 'Llama 3.1 70B (Versatile)',
    'llama-3.1-8b-instant': 'Llama 3.1 8B (Instant)',
    'mixtral-8x7b-32768': 'Mixtral 8x7B',
    'gemma2-9b-it': 'Gemma 2 9B',
};

export function ChatHeader({ selectedModel, availableModels, onModelChange, onToggleSidebar }: ChatHeaderProps) {
    // Handle model selection change
    const handleModelChange = (value: string) => {
        // Validate that the selected model is in our available models
        const model = availableModels.find(m => m.id === value);
        if (model) {
            onModelChange(model);
        }
    };

    // Get display name for a model
    const getModelDisplayName = (model: { id: string } | null): string => {
        if (!model) return "Select a model";
        return MODEL_DISPLAY_NAMES[model.id] || model.id;
    };

    return (
        <div className="chat-header px-4 py-3">
            <div className="flex items-center justify-between">
                <Button
                    variant="ghost"
                    size="icon"
                    onClick={onToggleSidebar}
                    className="md:hidden px-3"
                >
                    <Menu className="h-6 w-6" />
                </Button>
                {/* Model Selector */}
                <div className="flex items-center space-x-3">
                    <div className="sm:text-xs sm:ml-2 ml-0 text-sm text-muted-foreground">
                        Model Powered by Groq AI:
                    </div>
                    <Select
                        value={selectedModel?.id}
                        onValueChange={handleModelChange}
                    >
                        <SelectTrigger className="w-[240px] bg-transparent border-border">
                            <SelectValue>
                                {getModelDisplayName(selectedModel)}
                            </SelectValue>
                        </SelectTrigger>
                        <SelectContent className="glassmorphism">
                            {availableModels.map((model) => (
                                <SelectItem key={model.id} value={model.id}>
                                    <div className="flex flex-col items-start">
                                        <span className="font-medium">
                                            {getModelDisplayName(model)}
                                        </span>
                                        <span className="text-xs text-muted-foreground">
                                            {model.id}
                                        </span>
                                    </div>
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </div>
        </div>
    );
}