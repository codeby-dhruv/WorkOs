import type { Timestamp } from 'firebase/firestore';

export type TaskStatus = 'pending' | 'completed';

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  profileImage?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface Task {
  taskId: string;
  userId: string;
  username: string;
  profileImage?: string;
  title: string;
  description: string;
  imageUrl?: string;
  status: TaskStatus;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  subtasks: Subtask[];
  completedPercentage: number;
}

export type ChatThreadKind = 'community' | 'direct';
export type ChatReactionEmoji = '❤️' | '✅' | '⚡' | '👍' | '⭐';

export interface ChatReplyReference {
  messageId: string;
  senderId: string;
  senderName: string;
  text: string;
}

export interface ChatMessage {
  messageId: string;
  clientMessageId?: string;
  threadId: string;
  threadKind: ChatThreadKind;
  senderId: string;
  senderName: string;
  senderImage?: string;
  text: string;
  replyTo?: ChatReplyReference;
  reactions?: Partial<Record<ChatReactionEmoji, string[]>>;
  createdAt: Timestamp;
}

export interface DirectChat {
  chatId: string;
  participants: string[];
  participantNames: Record<string, string>;
  participantImages: Record<string, string>;
  lastMessage?: string;
  lastMessageAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface TypingStatus {
  id: string;
  threadId: string;
  userId: string;
  userName: string;
  isTyping: boolean;
  updatedAt?: Timestamp;
}
