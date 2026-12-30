// A message can arrive on the stream and again in the send response. Matching by
// ID shows it once.
function upsert(messages, message) {
  const index = messages.findIndex(({ id }) => id === message.id);
  if (index < 0) return [...messages, message];
  return messages.map((existing, i) => (i === index ? { ...existing, ...message } : existing));
}

const handlers = {
  RESET_ACCOUNT: (state) => ({ ...state, messages: [], conversations: [], removedConversationIds: new Set(), currentConversation: null, aiThinking: false, accountVersion: (state.accountVersion || 0) + 1 }),
  // The stream also returns the user's own message. Only a reply ends the wait.
  UPSERT_MESSAGE: (state, { message }) => ({
    ...state,
    messages: upsert(state.messages, message),
    aiThinking: message.from === 'user' ? state.aiThinking : false,
  }),
  // The response carries the stored message and the finished reply. A failed send
  // has neither. The user may have opened another conversation in the meantime.
  SEND_FINISHED(state, { conversationId, message, reply }) {
    if (state.currentConversation?.id !== conversationId) return state;
    const messages = [message, reply].filter(Boolean).reduce(upsert, state.messages);
    return { ...state, messages, aiThinking: false };
  },
  // A message with a timestamp is stored and complete, so late tokens are not added again.
  APPEND_MESSAGE_CONTENT: (state, action) => ({
    ...state,
    messages: state.messages.map((message) =>
      message.id === action.id && !message.timestamp ? { ...message, content: (message.content || '') + action.content } : message
    ),
  }),
  SET_MESSAGES: (state, action) => ({ ...state, messages: action.messages }),
  APPEND_CONVERSATIONS(state, action) {
    const seen = new Set(state.removedConversationIds);
    for (const { id } of state.conversations) seen.add(id);
    const conversations = [...state.conversations];
    for (const conversation of action.conversations) {
      if (seen.has(conversation.id)) continue;
      seen.add(conversation.id);
      conversations.push(conversation);
    }
    return { ...state, conversations };
  },
  ADD_CONVERSATION: (state, { conversation }) => ({
    ...state,
    conversations: [conversation, ...state.conversations.filter(({ id }) => id !== conversation.id)],
  }),
  UPDATE_CONVERSATION: (state, action) => ({
    ...state,
    conversations: state.conversations.map(conversation =>
      conversation.id === action.id ? { ...conversation, ...action.changes } : conversation
    ),
  }),
  REMOVE_CONVERSATION: (state, action) => ({
    ...state,
    conversations: state.conversations.filter(({ id }) => id !== action.id),
    removedConversationIds: new Set([...(state.removedConversationIds || []), action.id]),
  }),
  SET_CURRENT_CONVERSATION: (state, action) => ({ ...state, currentConversation: action.conversation }),
  TOGGLE_SIDEBAR: (state) => ({ ...state, sidebarOpen: !state.sidebarOpen }),
  SET_THEME: (state, action) => ({ ...state, theme: action.theme }),
  TOGGLE_MEMORY: (state) => ({ ...state, memory: !state.memory }),
  SET_AI_THINKING: (state, action) => ({ ...state, aiThinking: action.value }),
};

export function reducer(state, action) {
  return Object.hasOwn(handlers, action.type) ? handlers[action.type](state, action) : state;
}
