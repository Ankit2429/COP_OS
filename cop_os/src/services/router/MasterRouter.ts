import { RoutingTier } from '../api/providers/types';

const WORKSPACE_KEYWORDS = [
  'search', 'read', 'file', 'create', 'execute', 'run', 'terminal', 'bash', 'cmd',
  'system', 'directory', 'ls', 'mkdir', 'list', 'open', 'write'
];

const MAIN_BRAIN_KEYWORDS = [
  'function', 'const', 'class', 'react', 'redux', 'typescript', 'architecture',
  'explain', 'analyze', 'why', 'how', 'debug', 'error', 'bug', 'issue'
];

export class MasterRouter {
  static routeMessage(message: string): RoutingTier {
    const text = message.toLowerCase();

    // Check for workspace specialist needs (tools/system access)
    const needsWorkspace = WORKSPACE_KEYWORDS.some(kw => text.includes(kw));
    if (needsWorkspace) {
      return 'WORKSPACE_SPECIALIST';
    }

    // Check for deep analysis / coding
    const needsMainBrain = MAIN_BRAIN_KEYWORDS.some(kw => text.includes(kw));
    if (needsMainBrain || message.length > 200) {
      return 'MAIN_BRAIN';
    }

    // Default to fast chat for short, simple queries
    return 'FAST_CHAT';
  }
}
