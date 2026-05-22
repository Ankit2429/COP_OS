import debug from 'debug';
import { db } from '../../lib/db';
import type {
  PurgeResultData,
  Thread,
  ThreadDeleteData,
  ThreadMessage,
  ThreadMessagesData,
  ThreadsListData,
} from '../../types/thread';
import type {
  PersistedTurnState,
  TaskBoard,
  TaskBoardCard,
} from '../../types/turnState';

const generateTitleLog = debug('threadApi.generateTitleIfNeeded');

// Generate unique IDs if none provided
const generateId = () => `id_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

export const threadApi = {
  createNewThread: async (labels: string[] = []): Promise<Thread> => {
    const threadId = generateId();
    const now = new Date().toISOString();
    const newThread: Thread = {
      id: threadId,
      title: 'New Chat',
      chatId: null,
      isActive: true,
      messageCount: 0,
      lastMessageAt: now,
      createdAt: now,
      labels,
    };
    await db.threads.add(newThread);
    return newThread;
  },

  getThreads: async (): Promise<ThreadsListData> => {
    const threads = await db.threads.orderBy('lastMessageAt').reverse().toArray();
    return { threads, count: threads.length };
  },

  getThreadMessages: async (threadId: string): Promise<ThreadMessagesData> => {
    const messages = await db.messages.where('threadId').equals(threadId).sortBy('createdAt');
    // Map back to ThreadMessage (dropping threadId)
    const formattedMessages: ThreadMessage[] = messages.map(({ threadId: _, ...rest }) => rest as ThreadMessage);
    return { messages: formattedMessages, count: formattedMessages.length };
  },

  appendMessage: async (threadId: string, message: ThreadMessage): Promise<ThreadMessage> => {
    const now = new Date().toISOString();
    const messageToInsert = {
      ...message,
      id: message.id || generateId(),
      threadId,
      createdAt: message.createdAt || now,
    };

    await db.transaction('rw', db.threads, db.messages, async () => {
      await db.messages.add(messageToInsert);
      
      const thread = await db.threads.get(threadId);
      if (thread) {
        await db.threads.update(threadId, {
          messageCount: thread.messageCount + 1,
          lastMessageAt: now,
        });
      }
    });

    const { threadId: _, ...rest } = messageToInsert;
    return rest as ThreadMessage;
  },

  generateTitleIfNeeded: async (threadId: string, _assistantMessage?: string): Promise<Thread> => {
    generateTitleLog('enter threadId=%s', threadId);
    
    const thread = await db.threads.get(threadId);
    if (!thread) {
      throw new Error(`Thread not found: ${threadId}`);
    }

    if (thread.title === 'New Chat' && thread.messageCount > 0) {
      const messages = await db.messages.where('threadId').equals(threadId).sortBy('createdAt');
      const firstUserMsg = messages.find(m => m.sender === 'user');
      if (firstUserMsg) {
        // Very basic title generation for local-first
        const newTitle = firstUserMsg.content.substring(0, 30) + (firstUserMsg.content.length > 30 ? '...' : '');
        await db.threads.update(threadId, { title: newTitle });
        thread.title = newTitle;
      }
    }
    return thread;
  },

  updateMessage: async (
    threadId: string,
    messageId: string,
    extraMetadata: Record<string, unknown>
  ): Promise<ThreadMessage> => {
    const msg = await db.messages.get(messageId);
    if (!msg || msg.threadId !== threadId) {
      throw new Error(`Message not found: ${messageId}`);
    }

    const updated = {
      ...msg,
      extraMetadata: { ...msg.extraMetadata, ...extraMetadata },
    };
    await db.messages.put(updated);
    
    const { threadId: _, ...rest } = updated;
    return rest as ThreadMessage;
  },

  deleteThread: async (threadId: string): Promise<ThreadDeleteData> => {
    await db.transaction('rw', db.threads, db.messages, async () => {
      await db.threads.delete(threadId);
      const messagesToDelete = await db.messages.where('threadId').equals(threadId).primaryKeys();
      await db.messages.bulkDelete(messagesToDelete);
    });
    return { deleted: true };
  },

  purge: async (): Promise<PurgeResultData> => {
    let threadsCount = 0;
    let msgsCount = 0;
    await db.transaction('rw', db.threads, db.messages, async () => {
      threadsCount = await db.threads.count();
      msgsCount = await db.messages.count();
      await db.threads.clear();
      await db.messages.clear();
    });
    return {
      agentThreadsDeleted: threadsCount,
      messagesDeleted: msgsCount,
      agentMessagesDeleted: msgsCount,
    };
  },

  // Turn states / taskboards mock implementations (Not currently used by purely local flow, 
  // but kept for interface compatibility)
  getTurnState: async (_threadId: string): Promise<PersistedTurnState | null> => null,
  listTurnStates: async (): Promise<PersistedTurnState[]> => [],
  clearTurnState: async (_threadId: string): Promise<boolean> => true,
  getTaskBoard: async (_threadId: string): Promise<TaskBoard | null> => null,
  putTaskBoard: async (_threadId: string, _cards: TaskBoardCard[]): Promise<TaskBoard | null> => null,

  updateLabels: async (threadId: string, labels: string[]): Promise<Thread> => {
    const thread = await db.threads.get(threadId);
    if (!thread) throw new Error(`Thread not found: ${threadId}`);
    await db.threads.update(threadId, { labels });
    return { ...thread, labels };
  },
};
