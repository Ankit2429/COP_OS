import { AIProvider, AIProviderContext, AIProviderResponse } from './types';

export class FastChatProvider implements AIProvider {
  tier = 'FAST_CHAT' as const;
  id = 'fast-chat';

  async execute(context: AIProviderContext): Promise<AIProviderResponse> {
    const apiKey = localStorage.getItem('COP_OPENROUTER_API_KEY');
    if (!apiKey) {
      throw new Error('OpenRouter API key is missing. Please configure it in Settings.');
    }

    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'http://localhost:5173',
        'X-Title': 'COP_OS',
      },
      body: JSON.stringify({
        model: 'mistralai/mistral-7b-instruct',
        messages: [
          { role: 'system', content: 'You are COP_OS Fast Chat, a quick and helpful AI.' },
          { role: 'user', content: context.message }
        ],
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`OpenRouter Error: ${response.status} ${errorText}`);
    }

    const data = await response.json();
    return {
      content: data.choices[0].message.content,
    };
  }
}
