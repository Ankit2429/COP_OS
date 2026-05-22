import { AIProvider, AIProviderContext, AIProviderResponse } from './types';

export class WorkspaceSpecialistProvider implements AIProvider {
  tier = 'WORKSPACE_SPECIALIST' as const;
  id = 'workspace-specialist';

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
          parts: [{ text: 'You are COP_OS Workspace Specialist. You execute tools and manage the workspace. Emphasize that you are preparing the workspace and executing actions.' }]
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
