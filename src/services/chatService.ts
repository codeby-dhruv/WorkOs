import {
  addDoc,
  arrayRemove,
  arrayUnion,
  collection,
  doc,
  FieldPath,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import type { ChatMessage, ChatReactionEmoji, ChatReplyReference, ChatThreadKind, DirectChat, TypingStatus, UserProfile } from '../types';

const COMMUNITY_THREAD_ID = 'community';
export const CHAT_REACTIONS: ChatReactionEmoji[] = ['❤️', '✅', '⚡', '👍', '⭐'];

export type MessageChange = {
  type: 'added' | 'modified' | 'removed';
  message: ChatMessage;
};

export function getDirectChatId(firstUid: string, secondUid: string) {
  return [firstUid, secondUid].sort().join('__');
}

export function subscribeCommunityMessages(callback: (_changes: MessageChange[]) => void) {
  const messagesQuery = query(collection(db, 'communityMessages'), orderBy('createdAt', 'desc'), limit(160));
  return onSnapshot(
    messagesQuery,
    (snapshot) => {
      callback(
        snapshot.docChanges().map((change) => ({
          type: change.type,
          message: { ...(change.doc.data() as Omit<ChatMessage, 'messageId'>), messageId: change.doc.id }
        }))
      );
    },
    (error) => {
      console.error('Community message listener failed', error);
      callback([]);
    }
  );
}

export function subscribeDirectMessages(chatId: string, callback: (_changes: MessageChange[]) => void) {
  const messagesQuery = query(
    collection(db, 'directChats', chatId, 'messages'),
    orderBy('createdAt', 'desc'),
    limit(160)
  );
  return onSnapshot(
    messagesQuery,
    (snapshot) => {
      callback(
        snapshot.docChanges().map((change) => ({
          type: change.type,
          message: { ...(change.doc.data() as Omit<ChatMessage, 'messageId'>), messageId: change.doc.id }
        }))
      );
    },
    (error) => {
      console.error('Direct message listener failed', error);
      callback([]);
    }
  );
}

export function subscribeDirectChats(uid: string, callback: (_chats: DirectChat[]) => void) {
  const chatsQuery = query(collection(db, 'directChats'), where('participants', 'array-contains', uid));
  return onSnapshot(
    chatsQuery,
    (snapshot) => {
      callback(snapshot.docs.map((item) => ({ ...(item.data() as Omit<DirectChat, 'chatId'>), chatId: item.id })));
    },
    (error) => {
      console.error('Direct chat listener failed', error);
      callback([]);
    }
  );
}

function messagePayload(
  text: string,
  sender: UserProfile,
  threadId: string,
  threadKind: ChatThreadKind,
  clientMessageId?: string,
  replyTo?: ChatReplyReference
) {
  return {
    threadId,
    threadKind,
    senderId: sender.uid,
    senderName: sender.name,
    senderImage: sender.profileImage || '',
    clientMessageId: clientMessageId || '',
    text,
    replyTo: replyTo || null,
    reactions: {},
    createdAt: serverTimestamp()
  };
}

export async function sendCommunityMessage(
  text: string,
  sender: UserProfile,
  clientMessageId?: string,
  replyTo?: ChatReplyReference
) {
  const trimmed = text.trim();
  if (!trimmed) return;

  await addDoc(
    collection(db, 'communityMessages'),
    messagePayload(trimmed, sender, COMMUNITY_THREAD_ID, 'community', clientMessageId, replyTo)
  );
}

export async function sendDirectMessage(
  text: string,
  sender: UserProfile,
  receiver: UserProfile,
  clientMessageId?: string,
  replyTo?: ChatReplyReference
) {
  const trimmed = text.trim();
  if (!trimmed) return;

  const chatId = getDirectChatId(sender.uid, receiver.uid);
  const chatRef = doc(db, 'directChats', chatId);

  await setDoc(
    chatRef,
    {
      participants: [sender.uid, receiver.uid].sort(),
      participantNames: {
        [sender.uid]: sender.name,
        [receiver.uid]: receiver.name
      },
      participantImages: {
        [sender.uid]: sender.profileImage || '',
        [receiver.uid]: receiver.profileImage || ''
      },
      lastMessage: trimmed,
      lastMessageAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    },
    { merge: true }
  );

  await addDoc(
    collection(db, 'directChats', chatId, 'messages'),
    messagePayload(trimmed, sender, chatId, 'direct', clientMessageId, replyTo)
  );
}

export async function toggleMessageReaction(
  message: ChatMessage,
  userId: string,
  emoji: ChatReactionEmoji
) {
  const messageRef =
    message.threadKind === 'community'
      ? doc(db, 'communityMessages', message.messageId)
      : doc(db, 'directChats', message.threadId, 'messages', message.messageId);

  const hasReacted = Boolean(message.reactions?.[emoji]?.includes(userId));
  await updateDoc(
    messageRef,
    new FieldPath('reactions', emoji),
    hasReacted ? arrayRemove(userId) : arrayUnion(userId)
  );
}

export function subscribeTyping(threadId: string, callback: (_statuses: TypingStatus[]) => void) {
  const typingQuery = query(collection(db, 'typingStatus'), where('threadId', '==', threadId));
  return onSnapshot(
    typingQuery,
    (snapshot) => {
      callback(snapshot.docs.map((item) => ({ ...(item.data() as Omit<TypingStatus, 'id'>), id: item.id })));
    },
    (error) => {
      console.error('Typing listener failed', error);
      callback([]);
    }
  );
}

export async function setTypingStatus(threadId: string, user: UserProfile, isTyping: boolean) {
  return setDoc(
    doc(db, 'typingStatus', `${threadId}_${user.uid}`),
    {
      threadId,
      userId: user.uid,
      userName: user.name,
      isTyping,
      updatedAt: serverTimestamp()
    },
    { merge: true }
  );
}
