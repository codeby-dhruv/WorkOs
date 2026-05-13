import { FormEvent, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Timestamp } from 'firebase/firestore';
import { ArrowLeft, CheckCheck, ImagePlus, Megaphone, MessageCircle, Reply, Search, Send, UsersRound, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../providers/AuthProvider';
import {
  CHAT_REACTIONS,
  getDirectChatId,
  sendCommunityMessage,
  sendDirectMessage,
  setTypingStatus,
  subscribeCommunityMessages,
  subscribeDirectChats,
  subscribeDirectMessages,
  subscribeTyping,
  toggleMessageReaction
} from '../services/chatService';
import type { MessageChange } from '../services/chatService';
import { useTeamStore } from '../stores/teamStore';
import type { ChatMessage, ChatReactionEmoji, ChatReplyReference, DirectChat, TypingStatus, UserProfile } from '../types';
import { clockTime, relativeTime, toDate } from '../utils/date';
import { useUiStore } from '../stores/uiStore';

type ActiveThread =
  | { kind: 'community'; id: 'community' }
  | { kind: 'direct'; id: string; user: UserProfile };

const communityThread: ActiveThread = { kind: 'community', id: 'community' };

export function MessagesPage() {
  const { user, profile } = useAuth();
  const setBottomNavHidden = useUiStore((state) => state.setBottomNavHidden);
  const { users, startUsersSubscription } = useTeamStore();
  const [directChats, setDirectChats] = useState<DirectChat[]>([]);
  const [activeThread, setActiveThread] = useState<ActiveThread>(communityThread);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [typingStatuses, setTypingStatuses] = useState<TypingStatus[]>([]);
  const [messageText, setMessageText] = useState('');
  const [search, setSearch] = useState('');
  const [mobileThreadOpen, setMobileThreadOpen] = useState(false);
  const [mobileViewport, setMobileViewport] = useState({ height: 0, offsetTop: 0, locked: false });
  const [threadReady, setThreadReady] = useState(false);
  const [replyTo, setReplyTo] = useState<ChatReplyReference | null>(null);
  const [activeActionsMessageId, setActiveActionsMessageId] = useState<string | null>(null);
  const messagesViewportRef = useRef<HTMLDivElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const typingTimerRef = useRef<number | undefined>(undefined);

  const syncMessageChanges = useCallback((changes: MessageChange[]) => {
    setMessages((current) => {
      const next = new Map(current.map((message) => [message.messageId, message]));

      changes.forEach(({ type, message }) => {
        const optimisticId = message.clientMessageId;
        if (optimisticId && optimisticId !== message.messageId) {
          next.delete(optimisticId);
        }

        if (type === 'removed') {
          next.delete(message.messageId);
          return;
        }

        next.set(message.messageId, message);
      });

      return [...next.values()].sort(
        (first, second) => toDate(first.createdAt).getTime() - toDate(second.createdAt).getTime()
      );
    });
  }, []);

  useEffect(() => {
    startUsersSubscription();
    const unsubscribeChats = user ? subscribeDirectChats(user.uid, setDirectChats) : undefined;
    return () => {
      unsubscribeChats?.();
    };
  }, [startUsersSubscription, user]);

  useEffect(() => {
    setBottomNavHidden(mobileThreadOpen);
    const shouldLockBody = mobileThreadOpen && window.matchMedia('(max-width: 1023px)').matches;
    document.body.style.overflow = mobileThreadOpen ? 'hidden' : '';
    document.documentElement.style.overflow = mobileThreadOpen ? 'hidden' : '';
    document.body.style.position = shouldLockBody ? 'fixed' : '';
    document.body.style.width = shouldLockBody ? '100%' : '';
    document.body.style.height = shouldLockBody ? '100%' : '';
    return () => {
      setBottomNavHidden(false);
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
      document.body.style.position = '';
      document.body.style.width = '';
      document.body.style.height = '';
    };
  }, [mobileThreadOpen, setBottomNavHidden]);

  useEffect(() => {
    if (!mobileThreadOpen) {
      setMobileViewport({ height: 0, offsetTop: 0, locked: false });
      return;
    }

    const updateViewport = () => {
      const isMobileShell = window.matchMedia('(max-width: 1023px)').matches;
      const viewport = window.visualViewport;

      setMobileViewport({
        height: isMobileShell ? Math.floor(viewport?.height ?? window.innerHeight) : 0,
        offsetTop: isMobileShell ? Math.floor(viewport?.offsetTop ?? 0) : 0,
        locked: isMobileShell
      });
    };

    updateViewport();
    window.visualViewport?.addEventListener('resize', updateViewport);
    window.visualViewport?.addEventListener('scroll', updateViewport);
    window.addEventListener('resize', updateViewport);

    return () => {
      window.visualViewport?.removeEventListener('resize', updateViewport);
      window.visualViewport?.removeEventListener('scroll', updateViewport);
      window.removeEventListener('resize', updateViewport);
    };
  }, [mobileThreadOpen]);

  useEffect(() => {
    setMessages([]);
    setThreadReady(false);
    setReplyTo(null);
    setActiveActionsMessageId(null);
    if (activeThread.kind === 'community') {
      return subscribeCommunityMessages((changes) => {
        syncMessageChanges(changes);
        setThreadReady(true);
      });
    }

    return subscribeDirectMessages(activeThread.id, (changes) => {
      syncMessageChanges(changes);
      setThreadReady(true);
    });
  }, [activeThread, syncMessageChanges]);

  useEffect(() => {
    return subscribeTyping(activeThread.id, setTypingStatuses);
  }, [activeThread.id]);

  useLayoutEffect(() => {
    const viewport = messagesViewportRef.current;
    if (!viewport || !threadReady) return;
    viewport.scrollTop = viewport.scrollHeight;
  }, [messages.length, activeThread.id, threadReady]);

  useEffect(() => {
    return () => {
      if (profile) void setTypingStatus(activeThread.id, profile, false);
      if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
    };
  }, [activeThread.id, profile]);

  const teammates = useMemo(() => users.filter((item) => item.uid !== user?.uid), [user?.uid, users]);

  const filteredTeammates = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return teammates;
    return teammates.filter((item) => item.name.toLowerCase().includes(term) || item.email.toLowerCase().includes(term));
  }, [search, teammates]);

  const activeTitle = activeThread.kind === 'community' ? 'Work OS Community' : activeThread.user.name;
  const activeSubtitle =
    activeThread.kind === 'community'
      ? `${users.length} members can read updates here`
      : activeThread.user.email;
  const activeImage =
    activeThread.kind === 'community'
      ? '/workos.png'
      : activeThread.user.profileImage || `https://api.dicebear.com/9.x/initials/svg?seed=${activeThread.user.name}`;

  const visibleTyping = useMemo(() => {
    const now = Date.now();
    return typingStatuses.filter((status) => {
      if (!status.isTyping || status.userId === user?.uid) return false;
      return now - toDate(status.updatedAt).getTime() < 9000;
    });
  }, [typingStatuses, user?.uid]);

  const handleInputChange = (value: string) => {
    setMessageText(value);
    if (!profile) return;

    void setTypingStatus(activeThread.id, profile, value.trim().length > 0);
    if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
    typingTimerRef.current = window.setTimeout(() => {
      void setTypingStatus(activeThread.id, profile, false);
    }, 1800);
  };

  const handleReply = (message: ChatMessage) => {
    setReplyTo({
      messageId: message.messageId,
      senderId: message.senderId,
      senderName: message.senderName,
      text: message.text
    });
    setActiveActionsMessageId(null);
  };

  const handleReaction = async (message: ChatMessage, emoji: ChatReactionEmoji) => {
    if (!user) return;

    const previousMessages = messages;
    setMessages((current) =>
      current.map((item) => {
        if (item.messageId !== message.messageId) return item;

        const reactions = { ...(item.reactions || {}) };
        const currentUsers = reactions[emoji] || [];
        const hasReacted = currentUsers.includes(user.uid);
        const nextUsers = hasReacted
          ? currentUsers.filter((id) => id !== user.uid)
          : [...currentUsers, user.uid];

        if (nextUsers.length) {
          reactions[emoji] = nextUsers;
        } else {
          delete reactions[emoji];
        }

        return { ...item, reactions };
      })
    );
    setActiveActionsMessageId(null);

    try {
      await toggleMessageReaction(message, user.uid, emoji);
    } catch (error) {
      setMessages(previousMessages);
      toast.error(error instanceof Error ? error.message : 'Unable to update reaction');
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const trimmedMessage = messageText.trim();
    if (!profile || !trimmedMessage) return;

    const clientMessageId = `local_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    const optimisticMessage: ChatMessage = {
      messageId: clientMessageId,
      clientMessageId,
      threadId: activeThread.id,
      threadKind: activeThread.kind,
      senderId: profile.uid,
      senderName: profile.name,
      senderImage: profile.profileImage || '',
      text: trimmedMessage,
      replyTo: replyTo || undefined,
      reactions: {},
      createdAt: Timestamp.now()
    };

    setMessages((current) => [...current, optimisticMessage]);
    setMessageText('');
    setReplyTo(null);

    try {
      if (activeThread.kind === 'community') {
        await sendCommunityMessage(trimmedMessage, profile, clientMessageId, replyTo || undefined);
      } else {
        await sendDirectMessage(trimmedMessage, profile, activeThread.user, clientMessageId, replyTo || undefined);
      }
      await setTypingStatus(activeThread.id, profile, false);
    } catch (error) {
      setMessages((current) => current.filter((message) => message.messageId !== clientMessageId));
      setMessageText(trimmedMessage);
      setReplyTo(replyTo);
      toast.error(error instanceof Error ? error.message : 'Unable to send message');
    }
  };

  const openDirectThread = (member: UserProfile) => {
    if (!user) return;
    setActiveThread({ kind: 'direct', id: getDirectChatId(user.uid, member.uid), user: member });
    setMobileThreadOpen(true);
  };

  const chatPreview = (member: UserProfile) => {
    if (!user) return undefined;
    return directChats.find((chat) => chat.chatId === getDirectChatId(user.uid, member.uid));
  };

  return (
    <main className={`grid w-full overflow-hidden bg-white dark:bg-[#111b21] sm:mx-auto sm:h-[calc(100vh-5.5rem)] sm:max-w-[1800px] sm:gap-5 sm:bg-transparent sm:px-6 sm:py-5 sm:dark:bg-transparent lg:grid-cols-[24rem_1fr] xl:grid-cols-[26rem_1fr] ${
      mobileThreadOpen ? 'h-[100dvh] max-h-[100dvh] sm:max-h-none' : 'h-[calc(100dvh-6.25rem)]'
    }`}>
      <aside className={`min-h-0 overflow-hidden ${mobileThreadOpen ? 'hidden lg:block' : 'block'}`}>
        <div className="flex h-full min-h-0 flex-col overflow-hidden bg-white dark:bg-[#111b21] sm:rounded-[1.75rem] sm:border sm:border-white/80 sm:shadow-[0_18px_70px_rgba(28,54,67,0.18)] sm:dark:border-white/10">
          <div className="px-5 pb-4 pt-5 sm:p-4">
            <div className="mb-4">
              <div>
                <h1 className="text-2xl font-black tracking-normal">Messages</h1>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Community and direct messages</p>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-full border border-transparent bg-zinc-100 px-4 py-2.5 dark:bg-white/10">
              <Search className="h-4 w-4 text-zinc-400" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="w-full bg-transparent text-sm outline-none placeholder:text-zinc-400"
                placeholder="Search people"
              />
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-3 sm:px-3">
            <ThreadButton
              title="Work OS Community"
              subtitle="Updates everyone can read"
              image="/workos.png"
              active={activeThread.kind === 'community'}
              icon={<Megaphone className="h-4 w-4" />}
              onClick={() => {
                setActiveThread(communityThread);
                setMobileThreadOpen(true);
              }}
            />

            <div className="mb-2 mt-4 flex items-center gap-2 px-2 text-xs font-bold uppercase tracking-wide text-zinc-400">
              <UsersRound className="h-4 w-4" />
              People
            </div>

            <div className="space-y-1">
              {filteredTeammates.map((member) => {
                const preview = chatPreview(member);
                return (
                  <ThreadButton
                    key={member.uid}
                    title={member.name}
                    subtitle={preview?.lastMessage || member.email}
                    time={preview?.lastMessageAt ? relativeTime(preview.lastMessageAt) : undefined}
                    image={member.profileImage || `https://api.dicebear.com/9.x/initials/svg?seed=${member.name}`}
                    active={activeThread.kind === 'direct' && activeThread.user.uid === member.uid}
                    onClick={() => openDirectThread(member)}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </aside>

      <section
        style={
          mobileViewport.locked
            ? {
                height: `${mobileViewport.height}px`,
                top: `${mobileViewport.offsetTop}px`
              }
            : undefined
        }
        className={`min-h-0 overflow-hidden ${
        mobileThreadOpen
          ? 'fixed inset-x-0 top-0 z-50 block h-[100dvh] bg-white dark:bg-[#111b21] lg:static lg:z-auto lg:h-auto lg:bg-transparent lg:dark:bg-transparent'
          : 'hidden lg:block'
      }`}
      >
        <div className="flex h-full min-h-0 flex-col overflow-hidden bg-white dark:bg-[#111b21] sm:rounded-[1.75rem] sm:border sm:border-white/80 sm:shadow-[0_18px_70px_rgba(28,54,67,0.18)] sm:dark:border-white/10">
          <div className="shrink-0 flex items-center gap-3 border-b border-black/5 bg-white px-4 py-3 dark:border-white/10 dark:bg-[#111b21]">
            <button className="icon-button lg:hidden" onClick={() => setMobileThreadOpen(false)} aria-label="Back to chats">
              <ArrowLeft className="h-5 w-5" />
            </button>
            <img src={activeImage} alt="" className="h-11 w-11 rounded-full object-cover" />
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-base font-black">{activeTitle}</h2>
              <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
                {visibleTyping.length
                  ? `${visibleTyping.map((item) => item.userName).join(', ')} typing...`
                  : activeSubtitle}
              </p>
            </div>
          </div>

          <div
            ref={messagesViewportRef}
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-[#e5ddd5] bg-[radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.42)_1px,transparent_0)] bg-[length:18px_18px] p-4 dark:bg-[#0b141a] sm:p-6"
          >
            {messages.length ? (
              <div className={`space-y-3 ${threadReady ? 'opacity-100' : 'opacity-0'}`}>
                {messages.map((message) => (
                  <MessageBubble
                    key={message.messageId}
                    message={message}
                    mine={message.senderId === user?.uid}
                    showSender={activeThread.kind === 'community'}
                    currentUserId={user?.uid}
                    actionsOpen={activeActionsMessageId === message.messageId}
                    onToggleActions={() =>
                      setActiveActionsMessageId((messageId) => (messageId === message.messageId ? null : message.messageId))
                    }
                    onReply={() => handleReply(message)}
                    onReact={(emoji) => handleReaction(message, emoji)}
                  />
                ))}
                {visibleTyping.length > 0 && <TypingBubble />}
                <div ref={bottomRef} />
              </div>
            ) : (
              <div className="flex h-full items-center justify-center text-center">
                <div>
                  <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-white/80 text-chat-teal shadow-sm dark:bg-white/10 dark:text-chat-mint">
                    {activeThread.kind === 'community' ? <Megaphone className="h-7 w-7" /> : <MessageCircle className="h-7 w-7" />}
                  </div>
                  <h3 className="text-lg font-black">Start the conversation</h3>
                  <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                    {activeThread.kind === 'community'
                      ? 'Post an update for the whole team.'
                      : `Send a personal message to ${activeThread.user.name}.`}
                  </p>
                </div>
              </div>
            )}
          </div>

          <form onSubmit={handleSubmit} className="shrink-0 border-t border-black/5 bg-[#f0f2f5] p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] dark:border-white/10 dark:bg-[#111b21]">
            {replyTo ? (
              <div className="mb-2 flex items-center gap-3 rounded-2xl border-l-4 border-chat-teal bg-white px-3 py-2 shadow-sm dark:border-chat-mint dark:bg-[#202c33]">
                <Reply className="h-4 w-4 shrink-0 text-chat-teal dark:text-chat-mint" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-chat-teal dark:text-chat-mint">{replyTo.senderName}</p>
                  <p className="truncate text-xs text-zinc-500 dark:text-zinc-300">{replyTo.text}</p>
                </div>
                <button
                  type="button"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 focus:outline-none dark:hover:bg-white/10 dark:hover:text-white"
                  onClick={() => setReplyTo(null)}
                  aria-label="Cancel reply"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : null}
            <div className="flex min-h-12 items-end gap-2 rounded-full border border-zinc-200/70 bg-white px-2 py-1.5 dark:border-white/10 dark:bg-[#202c33]">
              <button
                type="button"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-zinc-400 transition hover:bg-zinc-100 hover:text-chat-teal focus:outline-none dark:hover:bg-white/10 dark:hover:text-chat-mint"
                aria-label="Attach photo"
              >
                <ImagePlus className="h-5 w-5" />
              </button>
              <textarea
                value={messageText}
                onChange={(event) => handleInputChange(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    void handleSubmit(event);
                  }
                }}
                onFocus={() => {
                  window.setTimeout(() => {
                    const viewport = messagesViewportRef.current;
                    if (viewport) viewport.scrollTop = viewport.scrollHeight;
                  }, 120);
                }}
                placeholder={activeThread.kind === 'community' ? 'Post a community update' : 'Type a message'}
                rows={1}
                className="max-h-28 min-h-9 flex-1 resize-none bg-transparent py-2 text-sm outline-none placeholder:text-zinc-400 focus:outline-none focus:ring-0 dark:text-white"
              />
              <button
                type="submit"
                disabled={!messageText.trim()}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-chat-teal transition hover:bg-chat-mint/15 focus:outline-none disabled:cursor-not-allowed disabled:text-zinc-300 dark:text-chat-mint dark:hover:bg-white/10 dark:disabled:text-zinc-600"
                aria-label="Send message"
              >
                <Send className="h-5 w-5" />
              </button>
            </div>
          </form>
        </div>
      </section>
    </main>
  );
}

function ThreadButton({
  title,
  subtitle,
  time,
  image,
  active,
  icon,
  unread,
  onClick
}: {
  title: string;
  subtitle: string;
  time?: string;
  image: string;
  active: boolean;
  icon?: ReactNode;
  unread?: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-3 rounded-[1.35rem] p-2.5 text-left transition hover:bg-zinc-50 dark:hover:bg-white/5 ${
        active ? 'bg-zinc-100 dark:bg-white/10' : ''
      }`}
    >
      <div className="relative shrink-0">
        <img src={image} alt="" className="h-12 w-12 rounded-full object-cover" />
        {icon ? (
          <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-black text-white ring-2 ring-white dark:bg-white dark:text-black dark:ring-[#111b21]">
            {icon}
          </span>
        ) : (
          <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-chat-mint dark:border-zinc-950" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-sm font-bold">{title}</p>
          {time ? <span className="shrink-0 text-[11px] text-zinc-400">{time}</span> : null}
        </div>
        <div className="mt-0.5 flex items-center justify-between gap-2">
          <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">{subtitle}</p>
          {unread ? (
            <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-black px-1.5 text-[10px] font-bold text-white dark:bg-white dark:text-black">
              {unread > 9 ? '9+' : unread}
            </span>
          ) : null}
        </div>
      </div>
    </button>
  );
}

function MessageBubble({
  message,
  mine,
  showSender,
  currentUserId,
  actionsOpen,
  onToggleActions,
  onReply,
  onReact
}: {
  message: ChatMessage;
  mine: boolean;
  showSender: boolean;
  currentUserId?: string;
  actionsOpen: boolean;
  onToggleActions: () => void;
  onReply: () => void;
  onReact: (emoji: ChatReactionEmoji) => void;
}) {
  const reactions = Object.entries(message.reactions || {}).filter(([, users]) => users?.length);
  const pointerStartRef = useRef<{ x: number; y: number; pointerType: string } | null>(null);
  const longPressTimerRef = useRef<number | undefined>(undefined);
  const suppressContextMenuRef = useRef(false);

  const clearLongPressTimer = () => {
    if (longPressTimerRef.current) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = undefined;
    }
  };

  return (
    <div className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
      <div className={`relative flex max-w-[86%] flex-col sm:max-w-[70%] ${mine ? 'items-end' : 'items-start'}`}>
        <div
          role="button"
          tabIndex={0}
          onContextMenu={(event) => {
            event.preventDefault();
            if (suppressContextMenuRef.current) {
              suppressContextMenuRef.current = false;
              return;
            }
            onToggleActions();
          }}
          onPointerDown={(event) => {
            pointerStartRef.current = {
              x: event.clientX,
              y: event.clientY,
              pointerType: event.pointerType
            };

            if (event.pointerType === 'touch') {
              clearLongPressTimer();
              longPressTimerRef.current = window.setTimeout(() => {
                suppressContextMenuRef.current = true;
                if (!actionsOpen) onToggleActions();
                window.setTimeout(() => {
                  suppressContextMenuRef.current = false;
                }, 900);
              }, 430);
            }
          }}
          onPointerMove={(event) => {
            const start = pointerStartRef.current;
            if (!start) return;

            const movedX = Math.abs(event.clientX - start.x);
            const movedY = Math.abs(event.clientY - start.y);
            if (movedX > 10 || movedY > 10) clearLongPressTimer();
          }}
          onPointerCancel={clearLongPressTimer}
          onPointerUp={(event) => {
            const start = pointerStartRef.current;
            clearLongPressTimer();
            pointerStartRef.current = null;
            if (!start) return;

            const deltaX = event.clientX - start.x;
            const deltaY = event.clientY - start.y;
            if (Math.abs(deltaX) > 56 && Math.abs(deltaY) < 36) {
              onReply();
            }
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') onToggleActions();
          }}
          onSelect={(event) => event.preventDefault()}
          className={`touch-pan-y min-w-0 max-w-full select-none rounded-2xl px-3.5 py-2 shadow-sm outline-none [-webkit-touch-callout:none] ${
            mine
              ? 'rounded-br-md bg-chat-soft text-zinc-950 dark:bg-[#005c4b] dark:text-white'
              : 'rounded-bl-md bg-white text-zinc-950 dark:bg-[#202c33] dark:text-white'
          }`}
        >
          {showSender && !mine ? <p className="mb-1 text-xs font-bold text-chat-teal dark:text-chat-mint">{message.senderName}</p> : null}
          {message.replyTo ? (
            <div className={`mb-2 rounded-xl border-l-4 px-3 py-2 text-xs ${
              mine
                ? 'border-chat-teal bg-white/55 dark:border-chat-mint dark:bg-black/15'
                : 'border-chat-teal bg-zinc-100 dark:border-chat-mint dark:bg-black/20'
            }`}>
              <p className="truncate font-bold text-chat-teal dark:text-chat-mint">{message.replyTo.senderName}</p>
              <p className="mt-0.5 line-clamp-2 break-all opacity-70 [overflow-wrap:anywhere]">{message.replyTo.text}</p>
            </div>
          ) : null}
          <p className="max-w-full whitespace-pre-wrap break-all text-sm leading-relaxed [overflow-wrap:anywhere]">{message.text}</p>
          <div className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${mine ? 'text-zinc-600 dark:text-white/65' : 'text-zinc-400'}`}>
            <span>{clockTime(message.createdAt)}</span>
            {mine ? <CheckCheck className="h-3.5 w-3.5 text-[#53bdeb]" /> : null}
          </div>
        </div>

        <div
          className={`mt-1 flex items-center gap-1 rounded-full bg-white/95 p-1 shadow-lg ring-1 ring-black/5 transition dark:bg-[#202c33] dark:ring-white/10 sm:absolute sm:top-1 sm:mt-0 ${
            mine ? 'sm:right-full sm:mr-2' : 'sm:left-full sm:ml-2'
          } ${actionsOpen ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
        >
          <button
            type="button"
            className="flex h-8 w-8 items-center justify-center rounded-full text-zinc-500 hover:bg-zinc-100 hover:text-chat-teal focus:outline-none dark:text-zinc-300 dark:hover:bg-white/10 dark:hover:text-chat-mint"
            onClick={(event) => {
              event.stopPropagation();
              onReply();
            }}
            aria-label="Reply to message"
          >
            <Reply className="h-4 w-4" />
          </button>
          {CHAT_REACTIONS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              className="flex h-8 w-8 items-center justify-center rounded-full text-base hover:bg-zinc-100 focus:outline-none dark:hover:bg-white/10"
              onClick={(event) => {
                event.stopPropagation();
                onReact(emoji);
              }}
              aria-label={`React with ${emoji}`}
            >
              {emoji}
            </button>
          ))}
        </div>

        {reactions.length ? (
          <div className={`mt-1 flex flex-wrap gap-1 ${mine ? 'justify-end' : 'justify-start'}`}>
            {reactions.map(([emoji, users]) => (
              <button
                key={emoji}
                type="button"
                className={`inline-flex h-7 items-center gap-1 rounded-full border bg-white px-2 text-xs shadow-sm focus:outline-none dark:bg-[#202c33] ${
                  currentUserId && users?.includes(currentUserId)
                    ? 'border-chat-teal text-chat-teal dark:border-chat-mint dark:text-chat-mint'
                    : 'border-transparent text-zinc-600 dark:text-zinc-300'
                }`}
                onClick={() => onReact(emoji as ChatReactionEmoji)}
              >
                <span>{emoji}</span>
                <span>{users?.length}</span>
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function TypingBubble() {
  return (
    <div className="flex justify-start">
      <div className="flex items-center gap-1 rounded-2xl rounded-bl-md bg-white px-4 py-3 shadow-sm dark:bg-[#202c33]">
        <span className="h-2 w-2 animate-bounce rounded-full bg-zinc-400 [animation-delay:-0.2s]" />
        <span className="h-2 w-2 animate-bounce rounded-full bg-zinc-400 [animation-delay:-0.1s]" />
        <span className="h-2 w-2 animate-bounce rounded-full bg-zinc-400" />
      </div>
    </div>
  );
}
