import Message from '../models/Message.js';
import Conversation from '../models/Conversation.js';
import User from '../models/User.js';

// @desc    Send a new message in a conversation
// @route   POST /api/messages
// @access  Private
export const sendMessage = async (req, res, next) => {
  try {
    const { content, conversationId, messageType = 'text', attachments } = req.body;

    if (!conversationId) {
      return res.status(400).json({
        success: false,
        message: 'conversationId is required'
      });
    }

    if (!content && (!attachments || attachments.length === 0) && !req.file) {
      return res.status(400).json({
        success: false,
        message: 'Message must contain either text content or an attachment'
      });
    }

    // Check if conversation exists and user is a participant
    const conversation = await Conversation.findOne({
      _id: conversationId,
      participants: req.user._id
    });

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found or access denied'
      });
    }

    // Process attachments if uploaded directly via multipart/form-data
    let processedAttachments = [];
    if (req.file) {
      const serverUrl = `${req.protocol}://${req.get('host')}`;
      const isImg = req.file.mimetype.startsWith('image/');
      processedAttachments.push({
        fileUrl: `${serverUrl}/uploads/${req.file.filename}`,
        fileName: req.file.originalname,
        fileType: req.file.mimetype,
        fileSize: req.file.size
      });
    } else if (Array.isArray(attachments)) {
      processedAttachments = attachments;
    }

    // Determine receiver for 1-on-1 chat
    let receiver = null;
    if (!conversation.isGroup) {
      const otherParticipant = conversation.participants.find(
        (p) => p.toString() !== req.user._id.toString()
      );
      if (otherParticipant) receiver = otherParticipant;
    }

    // Determine type
    let finalType = messageType;
    if (processedAttachments.length > 0) {
      const firstAtt = processedAttachments[0];
      finalType = firstAtt.fileType.startsWith('image/') ? 'image' : 'file';
    }

    const newMessage = await Message.create({
      sender: req.user._id,
      receiver,
      conversation: conversationId,
      content: content ? content.trim() : '',
      messageType: finalType,
      attachments: processedAttachments,
      readBy: [req.user._id],
      deliveredTo: [req.user._id]
    });

    // Update latest message in conversation
    await Conversation.findByIdAndUpdate(conversationId, {
      latestMessage: newMessage._id
    });

    // Populate full details for broadcasting and client return
    const populatedMessage = await Message.findById(newMessage._id)
      .populate('sender', 'name username profilePicture email isOnline lastSeen')
      .populate('receiver', 'name username profilePicture email')
      .populate({
        path: 'conversation',
        populate: {
          path: 'participants',
          select: 'name username profilePicture email isOnline'
        }
      });

    res.status(201).json({
      success: true,
      data: populatedMessage
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all messages for a conversation
// @route   GET /api/messages/:conversationId
// @access  Private
export const allMessages = async (req, res, next) => {
  try {
    const { conversationId } = req.params;

    // Verify conversation access
    const conversation = await Conversation.findOne({
      _id: conversationId,
      participants: req.user._id
    });

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found or access denied'
      });
    }

    // Mark all existing unread messages in this conversation as read by current user
    await Message.updateMany(
      {
        conversation: conversationId,
        readBy: { $ne: req.user._id }
      },
      {
        $addToSet: { readBy: req.user._id }
      }
    );

    const messages = await Message.find({ conversation: conversationId })
      .populate('sender', 'name username profilePicture email isOnline')
      .populate('readBy', 'name username')
      .sort({ createdAt: 1 });

    res.json({
      success: true,
      count: messages.length,
      data: messages
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Upload file/media attachment
// @route   POST /api/messages/upload
// @access  Private
export const uploadAttachment = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded'
      });
    }

    const serverUrl = `${req.protocol}://${req.get('host')}`;
    const fileUrl = `${serverUrl}/uploads/${req.file.filename}`;

    res.status(200).json({
      success: true,
      data: {
        fileUrl,
        fileName: req.file.originalname,
        fileType: req.file.mimetype,
        fileSize: req.file.size
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete message (soft delete)
// @route   DELETE /api/messages/:id
// @access  Private
export const deleteMessage = async (req, res, next) => {
  try {
    const message = await Message.findById(req.params.id);

    if (!message) {
      return res.status(404).json({ success: false, message: 'Message not found' });
    }

    // Only sender can delete their message
    if (message.sender.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You are only permitted to delete your own messages'
      });
    }

    message.isDeleted = true;
    message.content = 'This message was deleted';
    message.attachments = [];
    await message.save();

    res.json({
      success: true,
      message: 'Message deleted successfully',
      data: message
    });
  } catch (error) {
    next(error);
  }
};

