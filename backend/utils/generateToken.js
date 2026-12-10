import jwt from 'jsonwebtoken';

export const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'fallback_secret_realtime_chat_2026', {
    expiresIn: '30d'
  });
};

