// This is a comment to force a rebuild.
import { NextRequest, NextResponse } from 'next/server';
import { createChatCompletion, ChatMessage } from '@/lib/groq';
import Groq from 'groq-sdk';

export async function POST(request: NextRequest) {
    try {
        const { userMessage } = await request.json();

        if (!userMessage) {
            return NextResponse.json({ error: 'userMessage is required' }, { status: 400 });
        }

        const messages: ChatMessage[] = [
            {
                role: 'system',
                content: 'You are an expert in creating concise, relevant titles for conversations. Based on the user\'s first prompt, generate a short title (5 words or less) that summarizes the main topic of the conversation.'
            },
            {
                role: 'user',
                content: `User Prompt: "${userMessage}"`
            }
        ];

        const completion = await createChatCompletion(messages, 'llama-3.1-8b-instant', { maxTokens: 20, stream: false });
        const title = (completion as Groq.Chat.ChatCompletion).choices[0]?.message?.content?.trim().replace(/"/g, '') || 'New Chat';

        return NextResponse.json({ title });
    } catch (error) {
        console.error('Failed to generate title:', error);
        return NextResponse.json({ error: 'Failed to generate title' }, { status: 500 });
    }
}