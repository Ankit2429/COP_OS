export type RoutingTier = 'FAST_CHAT' | 'MAIN_BRAIN' | 'WORKSPACE_SPECIALIST';

export interface AIProviderContext {
  threadId: string;
  message: string;
  model: string;
  profileId: string | null;
  locale: string;
}

export interface AIProviderResponse {
  content: string;
  // If the provider executes tools, it can return them here,
  // or it can stream them back to Redux asynchronously.
}

export interface AIProvider {
  tier: RoutingTier;
  id: string;
  execute(context: AIProviderContext): Promise<AIProviderResponse>;
}
