'use server';

import { z } from 'zod';

// Zod schema for structured project scope extraction
const ScopeSchema = z.object({
  projectName: z.string(),
  summary: z.string(),
  deliverables: z.array(z.string()),
  timeline: z.string(),
  budgetRange: z.string(),
  risks: z.array(z.string()),
});

export type ScopeData = {
  projectName: string;
  summary: string;
  deliverables: string[];
  timeline: string;
  budgetRange: string;
  risks: string[];
};

export type GenerateScopeResult =
  | { success: true; data: ScopeData }
  | { success: false; error: string };

export async function generateScope(input: string): Promise<GenerateScopeResult> {
  if (!input.trim()) {
    return { success: false, error: 'Please provide client notes to analyze.' };
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 90000);

  try {
    const baseUrl = process.env.OLLAMA_BASE_URL?.replace('/v1', '') || 'http://127.0.0.1:11434';

    console.log('Calling Ollama API directly...');

    const response = await fetch(`${baseUrl}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        model: 'llama3.2',
        prompt: `You are a professional project scoping assistant. Analyze the client notes and return ONLY a valid JSON object (no markdown, no explanation, no code blocks).

Required JSON format:
{
  "projectName": "A professional, concise project name",
  "summary": "A 2-3 sentence professional summary of the project scope",
  "deliverables": ["deliverable 1", "deliverable 2", ...],
  "timeline": "The timeline or deadline formatted professionally",
  "budgetRange": "Budget as a range or fixed amount",
  "risks": ["risk 1", "risk 2", ...]
}

Client Notes:
${input}

Return ONLY the JSON object:`,
        stream: false,
        format: 'json',
      }),
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Ollama API error:', errorText);

      if (response.status === 404) {
        return { success: false, error: 'Model "llama3.2" not found. Please run: ollama pull llama3.2' };
      }
      return { success: false, error: `Ollama API error: ${response.status}` };
    }

    const data = await response.json();
    console.log('Ollama response received');

    // Parse and validate the JSON response
    const parsed = JSON.parse(data.response);
    const validated = ScopeSchema.parse(parsed);

    return { success: true, data: validated };
  } catch (error) {
    clearTimeout(timeoutId);
    console.error('Error:', error);

    if (error instanceof Error) {
      if (error.name === 'AbortError') {
        return { success: false, error: 'Request timed out. The model may be loading or overloaded.' };
      }
      if (error.message.includes('ECONNREFUSED') || error.message.includes('fetch failed')) {
        return { success: false, error: 'Cannot connect to Ollama. Please ensure Ollama is running.' };
      }
      if (error instanceof SyntaxError) {
        return { success: false, error: 'Invalid response from model. Please try again.' };
      }
      if (error instanceof z.ZodError) {
        return { success: false, error: 'Model returned incomplete data. Please try again.' };
      }
      return { success: false, error: error.message };
    }
    return { success: false, error: 'An unexpected error occurred.' };
  }
}
