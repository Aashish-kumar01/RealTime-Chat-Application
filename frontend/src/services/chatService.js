import api from './api';

export const chatService = {
  getUsers: async (search = '') => {
    const url = search ? `/users?search=${encodeURIComponent(search)}` : '/users';
    const response = await api.get(url);
    return response.data;
  },

  getUserById: async (id) => {
    const response = await api.get(`/users/${id}`);
    return response.data;
  },

  getConversations: async () => {
    const response = await api.get('/conversations');
    return response.data;
  },

  accessConversation: async (userId) => {
    const response = await api.post('/conversations', { userId });
    return response.data;
  },

  getConversationById: async (id) => {
    const response = await api.get(`/conversations/${id}`);
    return response.data;
  },

  createGroup: async ({ name, users, groupAvatar }) => {
    const response = await api.post('/groups', { name, users, groupAvatar });
    return response.data;
  },

  renameGroup: async (id, name) => {
    const response = await api.put(`/groups/${id}/rename`, { name });
    return response.data;
  },

  addToGroup: async (id, userId) => {
    const response = await api.put(`/groups/${id}/add`, { userId });
    return response.data;
  },

  removeFromGroup: async (id, userId) => {
    const response = await api.put(`/groups/${id}/remove`, { userId });
    return response.data;
  }
};

