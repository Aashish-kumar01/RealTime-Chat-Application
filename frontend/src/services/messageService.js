import api from './api';

export const messageService = {
  getMessages: async (conversationId) => {
    const response = await api.get(`/messages/${conversationId}`);
    return response.data;
  },

  sendMessage: async ({ conversationId, content, messageType = 'text', file, attachments }) => {
    if (file) {
      const formData = new FormData();
      formData.append('conversationId', conversationId);
      if (content) formData.append('content', content);
      formData.append('file', file);
      formData.append('messageType', messageType);

      const response = await api.post('/messages', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      return response.data;
    }

    const response = await api.post('/messages', {
      conversationId,
      content,
      messageType,
      attachments
    });
    return response.data;
  },

  uploadAttachment: async (file) => {
    const formData = new FormData();
    formData.append('file', file);

    const response = await api.post('/messages/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
    return response.data;
  },

  deleteMessage: async (id) => {
    const response = await api.delete(`/messages/${id}`);
    return response.data;
  }
};

