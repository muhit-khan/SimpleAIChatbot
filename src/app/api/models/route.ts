import { NextResponse } from 'next/server';
import { getAvailableModels } from '@/lib/groq';

export async function GET() {
    try {
        const models = await getAvailableModels();
        return NextResponse.json(models);
    } catch (error) {
        console.error('Failed to get available models:', error);
        return NextResponse.json({ error: 'Failed to get available models' }, { status: 500 });
    }
}
