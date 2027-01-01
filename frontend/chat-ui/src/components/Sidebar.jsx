/*
 * API endpoints used:
 *   GET /conversations                -> [{ id, title, pinned }]
 *   POST /conversations               -> { id, title, pinned }
 *   GET /messages/{conversationId}    -> [{ id, role, content }]
 *   POST /conversations/{id}/pin      -> body: { pinned: boolean }
 *
 * Private chat requests use the current backend account bearer and expect JSON.
 * A 401 clears the account and restores the visible sign-in state.
 * Collection pages use the current account and may pause at a rate limit.
 */
import React, { useEffect, useRef, useState } from 'react';
import { useStore } from '../store';

/**
 * @typedef {import('../types').Conversation} Conversation
 * @typedef {import('../types').Message} Message
 */

import { accountClient, get, post } from '../api';

/**
 * Sidebar containing conversation list and controls.
 * @returns {JSX.Element}
 */
export default function Sidebar() {
  const { state, dispatch } = useStore();
  const [loadState, setLoadState] = useState('loading');
  const resumeLoading = useRef(null);

  useEffect(() => {
    if (!accountClient.getToken()) return;
    const controller = new AbortController();
    const { signal } = controller;
    let nextPage = accountClient.collectionPages('/conversations', signal);
    let loading = false;
    let retryTimer;
    const load = async (restart = false) => {
      if (loading || signal.aborted) return;
      loading = true;
      setLoadState('loading');
      if (restart) nextPage = accountClient.collectionPages('/conversations', signal);
      try {
        for (let page = await nextPage(); page !== null; page = await nextPage()) {
          if (signal.aborted) return;
          if (page.length) dispatch({ type: 'APPEND_CONVERSATIONS', conversations: page });
        }
        if (!signal.aborted) setLoadState('complete');
      } catch (error) {
        if (signal.aborted) return;
        if (error.status === 429) {
          const delay = Math.min((error.retryAfter || 0) * 1000, 2 ** 31 - 1);
          setLoadState(delay ? 'waiting' : 'paused');
          if (delay) retryTimer = setTimeout(() => setLoadState('paused'), delay);
        } else {
          setLoadState('error');
        }
      } finally {
        loading = false;
      }
    };
    resumeLoading.current = load;
    load();
    return () => {
      controller.abort();
      clearTimeout(retryTimer);
      resumeLoading.current = null;
    };
  }, [dispatch]);

  const newChat = async () => {
    try {
      const convo = await post('/conversations', {});
      dispatch({ type: 'SET_CURRENT_CONVERSATION', conversation: convo });
      dispatch({ type: 'SET_MESSAGES', messages: [] });
      dispatch({ type: 'ADD_CONVERSATION', conversation: convo });
    } catch (e) {
      console.error(e);
    }
  };

  /**
   * Load a conversation and its messages.
   * @param {Conversation} c
   */
  const openConversation = async (c) => {
    try {
      const msgs = await get(`/messages/${c.id}`);
      dispatch({ type: 'SET_CURRENT_CONVERSATION', conversation: c });
      dispatch({ type: 'SET_MESSAGES', messages: msgs });
    } catch (e) {
      console.error(e);
    }
  };

  /**
   * Toggle the pinned state of a conversation.
   * @param {Conversation} c
   */
  const togglePin = async (c) => {
    try {
      await post(`/conversations/${c.id}/pin`, { pinned: !c.pinned });
      dispatch({ type: 'UPDATE_CONVERSATION', id: c.id, changes: { pinned: !c.pinned } });
    } catch (e) {
      console.error(e);
    }
  };

  /** @type {Conversation[]} */
  const pinned = state.conversations.filter((c) => c.pinned);
  /** @type {Conversation[]} */
  const others = state.conversations.filter((c) => !c.pinned);

  if (!accountClient.getToken()) {
    return <aside className="farm-pane" role="status">Sign in to use chat.</aside>;
  }

  return (
    <aside
      className="farm-pane max-w-full flex flex-col overflow-hidden"
      style={{ width: '320px' }}
    >
      <div className="sidebar-header">
        <h2 className="text-lg font-semibold">Field Notes</h2>
        <p className="text-sm text-[var(--color-muted)]">
          Revisit crop scouting sessions, agronomic planning, and harvest retrospectives.
        </p>
        <button className="farm-button" onClick={newChat}>
          ➕ Sow new chat
        </button>
      </div>
      <div className="sidebar-list" role="list">
        {loadState === 'loading' && state.conversations.length === 0 && (
          <div className="skeleton-field" style={{ height: 120 }} aria-hidden="true" />
        )}
        {pinned.length > 0 && (
          <section aria-label="Pinned conversations" className="space-y-3">
            <h3 className="text-xs uppercase tracking-[0.22em] text-[var(--color-muted)]">Pinned rows</h3>
            {pinned.map((c, index) => (
              <div
                role="listitem"
                key={c.id}
                className="farm-card sidebar-item"
                data-pinned="true"
                style={{ animationDelay: `${index * 80}ms` }}
                onClick={() => openConversation(c)}
              >
                <span className="truncate text-sm font-medium">{c.title}</span>
                <button
                  type="button"
                  className="message-action-button"
                  onClick={(e) => {
                    e.stopPropagation();
                    togglePin(c);
                  }}
                  title="Unpin conversation"
                >
                  📌
                </button>
              </div>
            ))}
          </section>
        )}
        {others.map((c, index) => (
          <div
            role="listitem"
            key={c.id}
            className="farm-card sidebar-item"
            style={{ animationDelay: `${(index + pinned.length) * 60}ms` }}
            onClick={() => openConversation(c)}
          >
            <span className="truncate text-sm font-medium">{c.title}</span>
            <button
              type="button"
              className="message-action-button"
              onClick={(e) => {
                e.stopPropagation();
                togglePin(c);
              }}
              title="Pin conversation"
            >
              📍
            </button>
          </div>
        ))}
        {loadState === 'complete' && state.conversations.length === 0 && (
          <p className="text-sm text-[var(--color-muted)]">
            You have not planted any chats yet. Start a new conversation to cultivate insights.
          </p>
        )}
      </div>
      {(loadState === 'waiting' || loadState === 'paused' || loadState === 'error') && (
        <div className="px-3 py-2 text-sm text-[var(--color-muted)]">
          <p role="status">
            {loadState === 'waiting' ? 'Conversation loading paused. Wait for the rate limit to reset.'
              : loadState === 'paused' ? 'You can resume loading conversations.'
                : 'Could not load conversations.'}
          </p>
          <button
            type="button"
            className="farm-button"
            disabled={loadState === 'waiting'}
            onClick={() => resumeLoading.current?.(loadState === 'error')}
          >
            {loadState === 'error' ? 'Reload conversations' : 'Resume loading'}
          </button>
        </div>
      )}
      <div className="sidebar-footer flex items-center justify-between">
        <button className="farm-button" onClick={() => dispatch({ type: 'TOGGLE_SIDEBAR' })}>
          Close barn doors
        </button>
        <span className="text-xs text-[var(--color-muted)]">{state.conversations.length} plots</span>
      </div>
    </aside>
  );
}
