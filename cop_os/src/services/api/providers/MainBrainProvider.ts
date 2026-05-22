import { AIProvider, AIProviderContext, AIProviderResponse } from './types';

export class MainBrainProvider implements AIProvider {
  tier = 'MAIN_BRAIN' as const;
  id = 'main-brain';

  async execute(context: AIProviderContext): Promise<AIProviderResponse> {
    const apiKey = localStorage.getItem('COP_GEMINI_API_KEY');
    if (!apiKey) {
      throw new Error('Gemini API key is missing. Please configure it in Settings.');
    }

    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text: context.message }]
          }
        ],
        systemInstruction: {
          parts: [{ text: 'You are COP_OS Main Brain, a highly intelligent and capable AI assistant specializing in reasoning and coding.' }]
        }
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Gemini Error: ${response.status} ${errorText}`);
    }

    const data = await response.json();
    return {
      content: data.candidates[0].content.parts[0].text,
    };
  }
}
