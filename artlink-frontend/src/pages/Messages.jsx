import { useState, useEffect, useRef, useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Client } from '@stomp/stompjs';
import { getConversations, getMessages, sendMessageRest } from '../api/messages';
import useAuthStore from '../store/authStore';
import AvatarPlaceholder from '../components/common/AvatarPlaceholder';
import LoadingSpinner from '../components/common/LoadingSpinner';
import './Messages.css';

/* ── Helpers ────────────────────────────────────────────────── */
function formatTime(iso) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch { return ''; }
}

/* ── Single conversation row ────────────────────────────────── */
function ConvoRow({ conv, isActive, onClick, onAvatarClick }) {
  return (
    <button
      className={`msg-convo-row ${isActive ? 'msg-convo-row--active' : ''}`}
      onClick={() => onClick(conv)}
    >
      <div
        className="msg-convo-avatar-wrap"
        onClick={(e) => { e.stopPropagation(); onAvatarClick(conv.userId); }}
        title={`View ${conv.username}'s profile`}
      >
        {conv.profilePicture
          ? <img src={conv.profilePicture} alt={conv.username} className="msg-convo-avatar" />
          : <AvatarPlaceholder name={conv.username || 'U'} size={44} />
        }
      </div>
      <div className="msg-convo-info">
        <span className="msg-convo-name">{conv.username || 'Unknown'}</span>
      </div>
    </button>
  );
}

/* ── Chat bubble ─────────────────────────────────────────────── */
function Bubble({ msg, isMine }) {
  return (
    <motion.div
      className={`msg-bubble-wrap ${isMine ? 'msg-bubble-wrap--mine' : ''}`}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18 }}
    >
      <div className={`msg-bubble ${isMine ? 'msg-bubble--mine' : 'msg-bubble--theirs'}`}>
        {msg.content}
      </div>
      <span className="msg-bubble-time">{formatTime(msg.createdAt)}</span>
    </motion.div>
  );
}

/* ── Main Messages page ─────────────────────────────────────── */
export default function Messages() {
  const { keycloakId } = useAuthStore();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const recipientParam = searchParams.get('recipient');
  const recipientUsername = searchParams.get('username');

  const [activeConv, setActiveConv] = useState(null);
  const [newDm, setNewDm] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [wsConnected, setWsConnected] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [sending, setSending] = useState(false);

  const stompRef = useRef(null);
  const convSubRef = useRef(null);   // current conversation subscription
  const bottomRef = useRef(null);
  const typingTimerRef = useRef(null);
  const autoSelectedRef = useRef(false);

  /* ── Conversations list ─────────────────────────────────── */
  const { data: conversations = [], isLoading: convsLoading } = useQuery({
    queryKey: ['conversations'],
    queryFn: getConversations,
    staleTime: 1000 * 30,
    refetchInterval: 15000,
    retry: 1,
  });

  /* ── Auto-select from ?recipient param ─────────────────── */
  useEffect(() => {
    if (!recipientParam || convsLoading || autoSelectedRef.current) return;
    autoSelectedRef.current = true;

    const existing = conversations.find((c) => c.userId === recipientParam);
    if (existing) {
      setActiveConv(existing);
      setNewDm(null);
    } else {
      setActiveConv(null);
      setNewDm({ recipientId: recipientParam, username: recipientUsername || 'User' });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [convsLoading]);

  /* ── Load history when conversation selected ─────────────── */
  useEffect(() => {
    if (!activeConv?.conversationId) return;
    setMessages([]);
    getMessages(activeConv.conversationId)
      .then((page) => {
        const msgs = page.content ?? page ?? [];
        setMessages([...msgs].reverse()); // oldest first
      })
      .catch((e) => { console.error('[Messages] history load failed', e); setMessages([]); });
  }, [activeConv?.conversationId]);

  /* ── Subscribe to active conversation topic ─────────────── */
  useEffect(() => {
    // Unsubscribe from old conversation
    if (convSubRef.current) {
      try { convSubRef.current.unsubscribe(); } catch {}
      convSubRef.current = null;
    }

    if (!activeConv?.conversationId || !stompRef.current?.connected) return;

    convSubRef.current = stompRef.current.subscribe(
      `/topic/conversation/${activeConv.conversationId}`,
      (frame) => {
        const msg = JSON.parse(frame.body);
        setMessages((prev) => {
          // replace optimistic OR add new
          const hasOpt = prev.some((m) => typeof m.id === 'string' && m.id.startsWith('opt-'));
          if (hasOpt && msg.senderId === keycloakId) {
            return prev.map((m) =>
              (typeof m.id === 'string' && m.id.startsWith('opt-')) ? msg : m
            );
          }
          if (prev.some((m) => m.id === msg.id)) return prev;
          return [...prev, msg];
        });
      }
    );

    // Typing subscription for this conversation
    const typingSub = stompRef.current.subscribe(
      `/topic/conversation/${activeConv.conversationId}/typing`,
      (frame) => {
        const data = JSON.parse(frame.body);
        if (data.senderId !== keycloakId) {
          setIsTyping(true);
          clearTimeout(typingTimerRef.current);
          typingTimerRef.current = setTimeout(() => setIsTyping(false), 2500);
        }
      }
    );

    return () => {
      try { convSubRef.current?.unsubscribe(); } catch {}
      try { typingSub.unsubscribe(); } catch {}
      convSubRef.current = null;
    };
  }, [activeConv?.conversationId, wsConnected, keycloakId]);

  /* ── STOMP WebSocket connection ─────────────────────────── */
  useEffect(() => {
    if (!keycloakId) return;

    const client = new Client({
      // Connect directly to port 8086 (message service WS endpoint)
      brokerURL: `ws://localhost:8086/ws`,
      reconnectDelay: 5000,
      onConnect: () => {
        console.log('[STOMP] connected');
        setWsConnected(true);
      },
      onDisconnect: () => {
        console.log('[STOMP] disconnected');
        setWsConnected(false);
      },
      onStompError: (frame) => {
        console.error('[STOMP] error', frame.headers?.message);
      },
      onWebSocketError: (err) => {
        console.error('[STOMP] ws error', err);
      },
    });

    client.activate();
    stompRef.current = client;

    return () => {
      client.deactivate();
      stompRef.current = null;
    };
  }, [keycloakId]);

  /* ── Auto-scroll ─────────────────────────────────────────── */
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  /* ── Send message ────────────────────────────────────────── */
  const handleSend = useCallback(async () => {
    const text = input.trim();
    if (!text || sending) return;
    if (!activeConv && !newDm) return;

    setSending(true);
    const tempId = `opt-${Date.now()}`;
    const optimistic = {
      id: tempId,
      senderId: keycloakId,
      content: text,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimistic]);
    setInput('');

    try {
      const payload = newDm
        ? { recipientId: newDm.recipientId, content: text }
        : { conversationId: activeConv.conversationId, content: text };

      const sent = await sendMessageRest(payload);

      // If WS is connected, the subscription will replace the optimistic message.
      // If WS is NOT connected, replace it manually:
      if (!stompRef.current?.connected) {
        setMessages((prev) =>
          prev.map((m) => (m.id === tempId ? sent : m))
        );
      }

      // If it was a new DM, conversation is now created — refresh list
      if (newDm) {
        setNewDm(null);
        const refreshed = await qc.fetchQuery({
          queryKey: ['conversations'],
          queryFn: getConversations,
          staleTime: 0,
        });
        // Auto-select the newly created conversation
        const created = refreshed?.find((c) => c.userId === payload.recipientId);
        if (created) setActiveConv(created);
        qc.invalidateQueries({ queryKey: ['conversations'] });
      }
    } catch (e) {
      console.error('[Messages] send failed', e);
      // Remove optimistic on failure
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
      setInput(text); // restore input
    } finally {
      setSending(false);
    }
  }, [input, activeConv, newDm, keycloakId, sending, qc]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  /* ── Typing notification ─────────────────────────────────── */
  const handleInputChange = (e) => {
    setInput(e.target.value);
    if (!activeConv?.conversationId || !stompRef.current?.connected) return;
    stompRef.current.publish({
      destination: '/app/chat.typing',
      body: JSON.stringify({ conversationId: activeConv.conversationId, typing: true }),
    });
  };

  const activeRecipient = activeConv || newDm;
  const noConvSelected = !activeRecipient;

  return (
    <div className="page messages-page">
      {/* ── Left: Conversation list ── */}
      <aside className="msg-sidebar">
        <div className="msg-sidebar-header">
          <h3 className="msg-sidebar-title">Messages</h3>
          <span
            className={`msg-ws-dot ${wsConnected ? 'msg-ws-dot--on' : 'msg-ws-dot--off'}`}
            title={wsConnected ? 'Real-time connected' : 'Connecting…'}
          />
        </div>

        <div className="msg-convo-list">
          {convsLoading && <LoadingSpinner center />}
          {!convsLoading && conversations.length === 0 && !newDm && (
            <div className="msg-empty-convo">
              <span>💬</span>
              <p>No conversations yet.<br />Message someone from their profile.</p>
            </div>
          )}
          {/* Pending new DM row */}
          {newDm && (
            <button className="msg-convo-row msg-convo-row--active">
              <div className="msg-convo-avatar-wrap">
                <AvatarPlaceholder name={newDm.username} size={44} />
              </div>
              <div className="msg-convo-info">
                <span className="msg-convo-name">{newDm.username}</span>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>New conversation</span>
              </div>
            </button>
          )}
          {conversations.map((conv) => (
            <ConvoRow
              key={conv.conversationId}
              conv={conv}
              isActive={activeConv?.conversationId === conv.conversationId}
              onClick={(c) => { setActiveConv(c); setNewDm(null); }}
              onAvatarClick={(uid) => navigate(`/search-profile/${uid}`)}
            />
          ))}
        </div>
      </aside>

      {/* ── Right: Chat window ── */}
      <section className="msg-chat">
        {noConvSelected ? (
          <div className="msg-empty-chat">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4 }}
              className="msg-empty-chat-inner"
            >
              <div className="msg-empty-icon">💬</div>
              <h3>Your Messages</h3>
              <p>Select a conversation to start chatting</p>
            </motion.div>
          </div>
        ) : (
          <>
            {/* Chat header — click to view profile */}
            <div className="msg-chat-header">
              <button
                className="msg-chat-header-profile"
                onClick={() => activeConv?.userId && navigate(`/search-profile/${activeConv.userId}`)}
                title={activeConv?.userId ? `View ${activeRecipient?.username}'s profile` : undefined}
                disabled={!activeConv?.userId}
              >
                {activeConv?.profilePicture
                  ? <img src={activeConv.profilePicture} alt={activeConv.username} className="msg-chat-avatar" />
                  : <AvatarPlaceholder name={activeRecipient?.username || 'U'} size={36} />
                }
                <div>
                  <div className="msg-chat-name msg-chat-name--link">{activeRecipient?.username}</div>
                  <div className="msg-chat-status">
                    {newDm ? (
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>
                        Send a message to start the conversation
                      </span>
                    ) : isTyping ? (
                      <span className="msg-typing-indicator">typing…</span>
                    ) : (
                      <span className={wsConnected ? 'msg-online' : 'msg-offline'}>
                        {wsConnected ? 'Online' : 'Connecting…'}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            </div>

            {/* Messages area */}
            <div className="msg-messages">
              {messages.length === 0 && (
                <div className="msg-no-messages">Say hello! 👋</div>
              )}
              {messages.map((msg) => (
                <Bubble
                  key={msg.id}
                  msg={msg}
                  isMine={msg.senderId === keycloakId}
                />
              ))}
              <div ref={bottomRef} />
            </div>

            {/* Input bar */}
            <div className="msg-input-bar">
              <textarea
                className="msg-input"
                placeholder="Type a message…"
                value={input}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                rows={1}
                id="msg-input"
                disabled={sending}
              />
              <button
                className="msg-send-btn"
                onClick={handleSend}
                disabled={!input.trim() || sending}
                id="msg-send"
                aria-label="Send message"
              >
                {sending ? (
                  <span style={{ fontSize: 10 }}>…</span>
                ) : (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
                    stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="22" y1="2" x2="11" y2="13"/>
                    <polygon points="22 2 15 22 11 13 2 9 22 2"/>
                  </svg>
                )}
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
