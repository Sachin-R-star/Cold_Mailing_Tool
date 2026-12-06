import { config } from '../../config.js';

interface LlmProvider {
  name: 'groq' | 'grok';
  endpoint: string;
  apiKey: string;
  model: string;
}

function resolveProvider(): LlmProvider | null {
  const { groqApiKey, grokApiKey, groqModel, grokModel } = config.ai;

  if (groqApiKey) {
    const isXaiKey = groqApiKey.startsWith('xai-');
    return isXaiKey
      ? {
          name: 'grok',
          endpoint: 'https://api.x.ai/v1/chat/completions',
          apiKey: groqApiKey,
          model: grokModel,
        }
      : {
          name: 'groq',
          endpoint: 'https://api.groq.com/openai/v1/chat/completions',
          apiKey: groqApiKey,
          model: groqModel,
        };
  }

  if (grokApiKey) {
    const isGroqKey = grokApiKey.startsWith('gsk_');
    return isGroqKey
      ? {
          name: 'groq',
          endpoint: 'https://api.groq.com/openai/v1/chat/completions',
          apiKey: grokApiKey,
          model: groqModel,
        }
      : {
          name: 'grok',
          endpoint: 'https://api.x.ai/v1/chat/completions',
          apiKey: grokApiKey,
          model: grokModel,
        };
  }

  return null;
}

export function isAiConfigured(): boolean {
  return resolveProvider() !== null;
}

export async function generateJsonCompletion<T>(options: {
  systemPrompt: string;
  userPrompt: string;
  temperature?: number;
  maxTokens?: number;
}): Promise<T | null> {
  const provider = resolveProvider();
  if (!provider) return null;

  try {
    const response = await fetch(provider.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${provider.apiKey}`,
      },
      body: JSON.stringify({
        model: provider.model,
        temperature: options.temperature ?? 0.25,
        max_tokens: options.maxTokens ?? 700,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: options.systemPrompt },
          { role: 'user', content: options.userPrompt },
        ],
      }),
      signal: AbortSignal.timeout(config.ai.timeoutMs),
    });

    if (!response.ok) {
      console.warn(`[AI:${provider.name}] HTTP ${response.status}; falling back to local engine.`);
      return null;
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string | null } }>;
    };
    const rawContent = data.choices?.[0]?.message?.content?.trim();
    if (!rawContent) return null;

    const cleaned = rawContent
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();

    return JSON.parse(cleaned) as T;
  } catch (error) {
    console.warn(
      `[AI:${provider.name}] Request failed (${error instanceof Error ? error.message : 'unknown'}); falling back to local engine.`,
    );
    return null;
  }
}
