const handlers = {
  RESET_ACCOUNT: (state) => ({ ...state, messages: [], conversations: [], removedConversationIds: new Set(), currentConversation: null, aiThinking: false, accountVersion: (state.accountVersion || 0) + 1 }),
  ADD_MESSAGE: (state, action) => ({ ...state, messages: [...state.messages, action.message] }),
  UPSERT_MESSAGE(state, action) {
    const index = state.messages.findIndex((message) => message.id === action.message.id);
    const messages = [...state.messages];
    if (index >= 0) messages[index] = { ...messages[index], ...action.message };
    else messages.push(action.message);
    return { ...state, messages };
  },
  APPEND_MESSAGE_CONTENT: (state, action) => ({
    ...state,
    messages: state.messages.map((message) =>
      message.id === action.id ? { ...message, content: (message.content || '') + action.content } : message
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
