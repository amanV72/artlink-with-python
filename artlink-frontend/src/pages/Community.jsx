import { useState, useEffect, useRef, useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Client } from '@stomp/stompjs';
import {
  getConversations, getMessages, sendMessageRest,
  createGroup, getAllGroups, joinCommunity, getConversationDetails,
} from '../api/messages';
import useAuthStore from '../store/authStore';
import AvatarPlaceholder from '../components/common/AvatarPlaceholder';
import LoadingSpinner from '../components/common/LoadingSpinner';
import './Community.css';

const COLORS = ['#7C3AED','#EC4899','#3B82F6','#10B981','#F59E0B','#6366F1','#EF4444','#14B8A6'];
const getColor = (name = '') => COLORS[(name.charCodeAt(0) || 0) % COLORS.length];

function formatTime(iso) {
  if (!iso) return '';
  try { return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); }
  catch { return ''; }
}

/* ── Create Community Modal ─────────────────────────────────── */
function CreateCommunityModal({ onClose, onCreated }) {
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCreate = async () => {
    if (!name.trim()) { setError('Community name is required'); return; }
    setLoading(true); setError('');
    try {
      const result = await createGroup({ name: name.trim(), memberIds: [] });
      onCreated(result);
    } catch {
      setError('Failed to create community. Please try again.');
    } finally { setLoading(false); }
  };

  return (
    <div className="comm-modal-overlay" onClick={onClose}>
      <motion.div
        className="comm-modal glass"
        initial={{ opacity: 0, scale: 0.92, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.92, y: 20 }}
        transition={{ duration: 0.22 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="comm-modal-header">
          <h3>Create Community</h3>
          <button className="comm-modal-close" onClick={onClose}>×</button>
        </div>
        <p className="comm-modal-subtitle">Communities are group chats where artists connect and collaborate.</p>
        <div className="comm-modal-field">
          <label htmlFor="comm-name">Community Name</label>
          <input id="comm-name" type="text" className="comm-modal-input"
            placeholder="e.g. Hip Hop Producers, Visual Art Guild…"
            value={name} onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
            autoFocus maxLength={60}
          />
          {error && <span className="comm-modal-error">{error}</span>}
        </div>
        <div className="comm-modal-actions">
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary comm-modal-create" onClick={handleCreate} disabled={loading || !name.trim()}>
            {loading ? 'Creating…' : 'Create Community'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

/* ── Discovery card ─────────────────────────────────────────── */
function DiscoveryCard({ group, onJoin, joining }) {
  const color = getColor(group.groupName);
  const isJoining = joining === group.conversationId;
  return (
    <motion.div
      className={`comm-discover-card glass ${group.isMember ? 'comm-discover-card--joined' : ''}`}
      initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.18 }}
    >
      <div className="comm-discover-avatar" style={{ background: `linear-gradient(135deg, ${color}88, ${color}33)` }}>
        {group.groupName[0].toUpperCase()}
      </div>
      <div className="comm-discover-info">
        <span className="comm-discover-name">{group.groupName}</span>
        <span className="comm-discover-meta">
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
            strokeLinecap="round" strokeLinejoin="round" style={{ display:'inline', verticalAlign:'middle', marginRight:3 }}>
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
            <path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
          </svg>
          {group.memberCount} member{group.memberCount !== 1 ? 's' : ''}
        </span>
      </div>
      {group.isMember
        ? <span className="comm-discover-badge">✓ Joined</span>
        : <button className="comm-discover-join" onClick={() => onJoin(group)} disabled={isJoining}>
            {isJoining ? '…' : 'Join'}
          </button>
      }
    </motion.div>
  );
}

/* ── Group row in sidebar ───────────────────────────────────── */
function GroupRow({ group, isActive, onClick }) {
  const color = getColor(group.groupName || group.username);
  return (
    <button className={`comm-group-row ${isActive ? 'comm-group-row--active' : ''}`} onClick={() => onClick(group)}>
      <div className="comm-group-avatar" style={{ background: `linear-gradient(135deg, ${color}88, ${color}33)` }}>
        {(group.groupName || group.username || 'G')[0].toUpperCase()}
      </div>
      <div className="comm-group-info">
        <span className="comm-group-name">{group.groupName || group.username}</span>
        <span className="comm-group-tag">Community</span>
      </div>
    </button>
  );
}

/* ── Chat bubble ─────────────────────────────────────────────── */
function Bubble({ msg, isMine, senderName }) {
  return (
    <motion.div
      className={`comm-bubble-wrap ${isMine ? 'comm-bubble-wrap--mine' : ''}`}
      initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.18 }}
    >
      {/* Show sender name above theirs messages */}
      {!isMine && senderName && (
        <span className="comm-bubble-sender">{senderName}</span>
      )}
      <div className={`comm-bubble ${isMine ? 'comm-bubble--mine' : 'comm-bubble--theirs'}`}>{msg.content}</div>
      <span className="comm-bubble-time">{formatTime(msg.createdAt)}</span>
    </motion.div>
  );
}

/* ── Members Drawer (slide-in from right) ───────────────────── */
function MembersDrawer({ conversationId, currentUserId, onNavigate, onClose }) {
  const { data: details, isLoading } = useQuery({
    queryKey: ['conv-details', conversationId],
    queryFn: () => getConversationDetails(conversationId),
    enabled: !!conversationId,
    staleTime: 1000 * 30,
    retry: 1,
  });
  const members = details?.members ?? [];

  return (
    <motion.aside
      className="comm-members-drawer"
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={{ type: 'tween', duration: 0.22 }}
    >
      <div className="comm-drawer-header">
        <div className="comm-drawer-title">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
            strokeLinecap="round" strokeLinejoin="round">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
            <circle cx="9" cy="7" r="4"/>
            <path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
          </svg>
          Members
          {members.length > 0 && <span className="comm-drawer-count">{members.length}</span>}
        </div>
        <button className="comm-drawer-close" onClick={onClose} aria-label="Close members">×</button>
      </div>

      <div className="comm-drawer-list">
        {isLoading && <LoadingSpinner center />}
        {!isLoading && members.length === 0 && (
          <p className="comm-drawer-empty">No members found</p>
        )}
        {members.map((m) => {
          const isMe = m.keycloakId === currentUserId;
          return (
            <button
              key={m.keycloakId}
              className={`comm-drawer-member ${isMe ? 'comm-drawer-member--me' : ''}`}
              onClick={() => !isMe && onNavigate(m.keycloakId)}
              disabled={isMe}
              title={isMe ? 'You' : `View ${m.fullName}'s profile`}
            >
              <div className="comm-drawer-avatar">
                {m.profilePicture
                  ? <img src={m.profilePicture} alt={m.fullName} className="comm-drawer-img" />
                  : <AvatarPlaceholder name={m.fullName || '?'} size={36} />
                }
                <span className="comm-drawer-dot" />
              </div>
              <div className="comm-drawer-info">
                <span className="comm-drawer-name">{m.fullName || m.keycloakId}</span>
                {isMe && <span className="comm-drawer-you">You</span>}
              </div>
              {!isMe && (
                <svg className="comm-drawer-arrow" width="13" height="13" viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="9 18 15 12 9 6"/>
                </svg>
              )}
            </button>
          );
        })}
      </div>
    </motion.aside>
  );
}

/* ══════════════════════════════════════════════════════════════ */
export default function Community() {
  const { keycloakId } = useAuthStore();
  const qc = useQueryClient();
  const navigate = useNavigate();

  const [tab, setTab] = useState('mine');
  const [activeGroup, setActiveGroup] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [wsConnected, setWsConnected] = useState(false);
  const [sending, setSending] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [joining, setJoining] = useState(null);
  const [showMembers, setShowMembers] = useState(false);   // toggled by clicking community name

  const stompRef = useRef(null);
  const convSubRef = useRef(null);
  const bottomRef = useRef(null);

  /* ── My groups ──────────────────────────────────────────── */
  const { data: allConvs = [], isLoading: myLoading } = useQuery({
    queryKey: ['conversations'],
    queryFn: getConversations,
    staleTime: 1000 * 30,
    enabled: !!keycloakId,
    retry: 1,
  });
  const myGroups = allConvs.filter((c) => c.type === 'GROUP');

  /* ── Discovery groups ───────────────────────────────────── */
  const { data: allGroups = [], isLoading: discoverLoading, refetch: refetchDiscover } = useQuery({
    queryKey: ['all-groups'],
    queryFn: getAllGroups,
    staleTime: 1000 * 60,
    enabled: !!keycloakId,
    retry: 1,
  });

  /* ── Load messages ──────────────────────────────────────── */
  useEffect(() => {
    if (!activeGroup?.conversationId) return;
    setMessages([]);
    setShowMembers(false);
    getMessages(activeGroup.conversationId)
      .then((page) => setMessages([...(page.content ?? page ?? [])].reverse()))
      .catch(() => setMessages([]));
  }, [activeGroup?.conversationId]);

  /* ── STOMP subscribe ────────────────────────────────────── */
  useEffect(() => {
    if (convSubRef.current) { try { convSubRef.current.unsubscribe(); } catch {} convSubRef.current = null; }
    if (!activeGroup?.conversationId || !stompRef.current?.connected) return;
    convSubRef.current = stompRef.current.subscribe(
      `/topic/conversation/${activeGroup.conversationId}`,
      (frame) => {
        const msg = JSON.parse(frame.body);
        setMessages((prev) => {
          // Already have real message with this ID → skip
          if (prev.some((m) => m.id === msg.id)) return prev;
          // Check for an optimistic (temp) message from same sender with same content
          // → replace it with the confirmed real message instead of appending
          const optIdx = prev.findIndex(
            (m) => String(m.id).startsWith('opt-') &&
                   m.senderId === msg.senderId &&
                   m.content === msg.content
          );
          if (optIdx !== -1) {
            const next = [...prev];
            next[optIdx] = msg;  // replace optimistic with real
            return next;
          }
          return [...prev, msg];
        });
      }
    );
    return () => { try { convSubRef.current?.unsubscribe(); } catch {} convSubRef.current = null; };
  }, [activeGroup?.conversationId, wsConnected]);

  /* ── STOMP client ───────────────────────────────────────── */
  useEffect(() => {
    if (!keycloakId) return;
    const client = new Client({
      brokerURL: 'ws://localhost:8086/ws',
      reconnectDelay: 5000,
      onConnect: () => setWsConnected(true),
      onDisconnect: () => setWsConnected(false),
    });
    client.activate();
    stompRef.current = client;
    return () => { client.deactivate(); stompRef.current = null; };
  }, [keycloakId]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  /* ── Send ───────────────────────────────────────────────── */
  const handleSend = useCallback(async () => {
    const text = input.trim();
    if (!text || sending || !activeGroup) return;
    setSending(true);
    const tempId = `opt-${Date.now()}`;
    setMessages((prev) => [...prev, { id: tempId, senderId: keycloakId, content: text, createdAt: new Date().toISOString() }]);
    setInput('');
    try {
      const sent = await sendMessageRest({ conversationId: activeGroup.conversationId, content: text });
      // Always replace the optimistic entry with the confirmed real message.
      // If STOMP already replaced it (real ID in list), the map is a no-op.
      setMessages((prev) => {
        // If real message already landed via STOMP, just remove the temp
        if (prev.some((m) => m.id === sent.id)) {
          return prev.filter((m) => m.id !== tempId);
        }
        // Otherwise replace temp with real
        return prev.map((m) => m.id === tempId ? sent : m);
      });
    } catch {
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
      setInput(text);
    } finally { setSending(false); }
  }, [input, activeGroup, keycloakId, sending]);

  /* ── Join ───────────────────────────────────────────────── */
  const handleJoin = useCallback(async (group) => {
    setJoining(group.conversationId);
    try {
      await joinCommunity(group.conversationId);
      await Promise.all([qc.invalidateQueries({ queryKey: ['conversations'] }), refetchDiscover()]);
      setTab('mine');
      setActiveGroup({ conversationId: group.conversationId, type: 'GROUP', groupName: group.groupName, username: group.groupName });
    } catch (e) { console.error('Join failed', e); }
    finally { setJoining(null); }
  }, [qc, refetchDiscover]);

  /* ── Create ─────────────────────────────────────────────── */
  const handleCreated = (newGroup) => {
    setShowCreate(false);
    qc.invalidateQueries({ queryKey: ['conversations'] });
    refetchDiscover();
    setTab('mine');
    setActiveGroup(newGroup);
  };

  const groupName = activeGroup?.groupName || activeGroup?.username || '';
  const color = getColor(groupName);

  /* ── Member map for sender names ────────────────────────── */
  const { data: convDetails } = useQuery({
    queryKey: ['conv-details', activeGroup?.conversationId],
    queryFn: () => getConversationDetails(activeGroup.conversationId),
    enabled: !!activeGroup?.conversationId,
    staleTime: 1000 * 60,
    retry: 1,
  });
  // keycloakId → fullName
  const memberMap = Object.fromEntries(
    (convDetails?.members ?? []).map((m) => [m.keycloakId, m.fullName])
  );

  return (
    <div className="page community-page">

      {/* ── Left sidebar ── */}
      <aside className="comm-sidebar">
        <div className="comm-sidebar-header">
          <h3 className="comm-sidebar-title">Communities</h3>
          <span className={`comm-ws-dot ${wsConnected ? 'comm-ws-dot--on' : 'comm-ws-dot--off'}`}
            title={wsConnected ? 'Real-time' : 'Connecting…'} />
        </div>

        {/* Tab switcher */}
        <div className="comm-sidebar-tabs">
          <button className={`comm-tab ${tab === 'mine' ? 'comm-tab--active' : ''}`} onClick={() => setTab('mine')}>
            My Groups
          </button>
          <button className={`comm-tab ${tab === 'discover' ? 'comm-tab--active' : ''}`} onClick={() => setTab('discover')}>
            Discover
          </button>
        </div>

        {/* My Groups */}
        {tab === 'mine' && (
          <>
            <button className="comm-create-btn" onClick={() => setShowCreate(true)}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
                strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
              </svg>
              Create Community
            </button>
            <div className="comm-group-list">
              {myLoading && <LoadingSpinner center />}
              {!myLoading && myGroups.length === 0 && (
                <div className="comm-empty-list">
                  <span>🏘️</span>
                  <p>No communities yet.<br/>Create or discover one!</p>
                </div>
              )}
              {myGroups.map((g) => (
                <GroupRow key={g.conversationId} group={g}
                  isActive={activeGroup?.conversationId === g.conversationId}
                  onClick={(g) => { setActiveGroup(g); }}
                />
              ))}
            </div>
          </>
        )}

        {/* Discover */}
        {tab === 'discover' && (
          <div className="comm-discover-list">
            {discoverLoading && <LoadingSpinner center />}
            {!discoverLoading && allGroups.length === 0 && (
              <div className="comm-empty-list"><span>🔍</span><p>No communities yet.<br/>Be the first!</p></div>
            )}
            {allGroups.map((g) => (
              <DiscoveryCard key={g.conversationId} group={g} onJoin={handleJoin} joining={joining} />
            ))}
          </div>
        )}
      </aside>

      {/* ── Centre: Chat ── */}
      <section className="comm-chat">
        {!activeGroup ? (
          <div className="comm-empty-chat">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.4 }}
              className="comm-empty-chat-inner"
            >
              <div className="comm-empty-icon">🏘️</div>
              <h3>Your Communities</h3>
              <p>Select a community to start chatting, discover new ones, or create your own!</p>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 18 }}>
                <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Create</button>
                <button className="btn btn-ghost" onClick={() => setTab('discover')}>Discover</button>
              </div>
            </motion.div>
          </div>
        ) : (
          <>
            {/* ── Chat header — click name to open members ── */}
            <div className="comm-chat-header">
              <button
                className="comm-chat-header-btn"
                onClick={() => setShowMembers((v) => !v)}
                title="Click to view members"
              >
                <div className="comm-chat-header-avatar" style={{ background: `linear-gradient(135deg, ${color}88, ${color}33)` }}>
                  {groupName[0]?.toUpperCase() || 'G'}
                </div>
                <div className="comm-chat-header-info">
                  <span className="comm-chat-name">{groupName}</span>
                  <span className="comm-chat-subtitle">
                    {showMembers
                      ? 'Click to close members'
                      : 'Click to view members'}
                  </span>
                </div>
                <svg
                  className={`comm-chat-chevron ${showMembers ? 'comm-chat-chevron--up' : ''}`}
                  width="14" height="14" viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="6 9 12 15 18 9"/>
                </svg>
              </button>

              {/* Live indicator */}
              <span className={`comm-live-badge ${wsConnected ? 'comm-live-badge--on' : ''}`}>
                <span className="comm-live-dot" />
                {wsConnected ? 'Live' : 'Connecting'}
              </span>
            </div>

            {/* ── Messages ── */}
            <div className="comm-messages">
              {messages.length === 0 && (
                <div className="comm-no-messages">No messages yet. Say hello to the community! 👋</div>
              )}
              {messages.map((msg) => (
                <Bubble
                  key={msg.id}
                  msg={msg}
                  isMine={msg.senderId === keycloakId}
                  senderName={msg.senderId !== keycloakId ? (memberMap[msg.senderId] || msg.senderId) : null}
                />
              ))}
              <div ref={bottomRef} />
            </div>

            {/* ── Input bar ── */}
            <div className="comm-input-bar">
              <textarea
                className="comm-input"
                placeholder={`Message ${groupName}…`}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
                rows={1} disabled={sending} id="comm-input"
              />
              <button className="comm-send-btn" onClick={handleSend} disabled={!input.trim() || sending} aria-label="Send">
                {sending ? <span style={{ fontSize: 10 }}>…</span> : (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"
                    strokeLinecap="round" strokeLinejoin="round">
                    <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
                  </svg>
                )}
              </button>
            </div>
          </>
        )}
      </section>

      {/* ── Members Drawer (slides in over chat) ── */}
      <AnimatePresence>
        {activeGroup && showMembers && (
          <MembersDrawer
            conversationId={activeGroup.conversationId}
            currentUserId={keycloakId}
            onNavigate={(uid) => navigate(`/search-profile/${uid}`)}
            onClose={() => setShowMembers(false)}
          />
        )}
      </AnimatePresence>

      {/* Create modal */}
      <AnimatePresence>
        {showCreate && <CreateCommunityModal onClose={() => setShowCreate(false)} onCreated={handleCreated} />}
      </AnimatePresence>
    </div>
  );
}
