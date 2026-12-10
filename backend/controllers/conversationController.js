import Conversation from '../models/Conversation.js';
import User from '../models/User.js';
import Message from '../models/Message.js';

// @desc    Create or get one-on-one conversation
// @route   POST /api/conversations
// @access  Private
export const accessConversation = async (req, res, next) => {
  try {
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: 'UserId parameter is required to access conversation'
      });
    }

    if (userId.toString() === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'Cannot create conversation with yourself'
      });
    }

    // Verify recipient exists
    const targetUser = await User.findById(userId);
    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: 'Recipient user does not exist'
      });
    }

    // Check if conversation already exists between these two users
    let isChat = await Conversation.find({
      isGroup: false,
      $and: [
        { participants: { $elemMatch: { $eq: req.user._id } } },
        { participants: { $elemMatch: { $eq: userId } } }
      ]
    })
      .populate('participants', '-password')
      .populate({
        path: 'latestMessage',
        populate: {
          path: 'sender',
          select: 'name username profilePicture email'
        }
      });

    if (isChat.length > 0) {
      return res.json({
        success: true,
        data: isChat[0]
      });
    }

    // Create new one-on-one conversation
    const chatData = {
      isGroup: false,
      participants: [req.user._id, userId]
    };

    const createdChat = await Conversation.create(chatData);
    const fullChat = await Conversation.findById(createdChat._id).populate(
      'participants',
      '-password'
    );

    return res.status(201).json({
      success: true,
      data: fullChat
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Fetch all conversations for current user with unread counts
// @route   GET /api/conversations
// @access  Private
export const fetchConversations = async (req, res, next) => {
  try {
    const conversations = await Conversation.find({
      participants: { $elemMatch: { $eq: req.user._id } }
    })
      .populate('participants', '-password')
      .populate('groupAdmin', '-password')
      .populate({
        path: 'latestMessage',
        populate: {
          path: 'sender',
          select: 'name username profilePicture email'
        }
      })
      .sort({ updatedAt: -1 });

    // Calculate unread count for each conversation
    const conversationWithUnread = await Promise.all(
      conversations.map(async (conv) => {
        const unreadCount = await Message.countDocuments({
          conversation: conv._id,
          sender: { $ne: req.user._id },
          readBy: { $ne: req.user._id }
        });

        const convObj = conv.toObject();
        convObj.unreadCount = unreadCount;
        return convObj;
      })
    );

    res.json({
      success: true,
      count: conversationWithUnread.length,
      data: conversationWithUnread
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single conversation by ID
// @route   GET /api/conversations/:id
// @access  Private
export const getConversationById = async (req, res, next) => {
  try {
    const conversation = await Conversation.findOne({
      _id: req.params.id,
      participants: { $elemMatch: { $eq: req.user._id } }
    })
      .populate('participants', '-password')
      .populate('groupAdmin', '-password')
      .populate({
        path: 'latestMessage',
        populate: {
          path: 'sender',
          select: 'name username profilePicture email'
        }
      });

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found or access denied'
      });
    }

    res.json({
      success: true,
      data: conversation
    });
  } catch (error) {
    next(error);
  }
};

