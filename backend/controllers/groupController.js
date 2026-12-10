import Conversation from '../models/Conversation.js';
import User from '../models/User.js';

// @desc    Create a new group chat
// @route   POST /api/groups
// @access  Private
export const createGroup = async (req, res, next) => {
  try {
    let { name, users, groupAvatar } = req.body;

    if (!name || !users) {
      return res.status(400).json({
        success: false,
        message: 'Please provide group name and participant list'
      });
    }

    if (typeof users === 'string') {
      try {
        users = JSON.parse(users);
      } catch (e) {
        users = [users];
      }
    }

    if (!Array.isArray(users) || users.length < 1) {
      return res.status(400).json({
        success: false,
        message: 'A group chat requires at least 1 other participant'
      });
    }

    // Add current user to members list if not already present
    const participants = [...new Set([...users, req.user._id.toString()])];

    // Verify all users exist
    const validUsers = await User.find({ _id: { $in: participants } });
    if (validUsers.length !== participants.length) {
      return res.status(400).json({
        success: false,
        message: 'One or more selected participants do not exist'
      });
    }

    const defaultGroupAvatar =
      groupAvatar ||
      `https://api.dicebear.com/7.x/identicon/svg?seed=${encodeURIComponent(name)}&backgroundColor=4338ca`;

    const groupChat = await Conversation.create({
      groupName: name.trim(),
      participants,
      isGroup: true,
      groupAdmin: req.user._id,
      groupAvatar: defaultGroupAvatar
    });

    const fullGroupChat = await Conversation.findById(groupChat._id)
      .populate('participants', '-password')
      .populate('groupAdmin', '-password');

    res.status(201).json({
      success: true,
      message: 'Group created successfully',
      data: fullGroupChat
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Rename a group chat
// @route   PUT /api/groups/:id/rename
// @access  Private
export const renameGroup = async (req, res, next) => {
  try {
    const { name } = req.body;
    const { id } = req.params;

    if (!name) {
      return res.status(400).json({ success: false, message: 'New group name is required' });
    }

    const updatedChat = await Conversation.findOneAndUpdate(
      { _id: id, isGroup: true, participants: req.user._id },
      { groupName: name.trim() },
      { new: true }
    )
      .populate('participants', '-password')
      .populate('groupAdmin', '-password');

    if (!updatedChat) {
      return res.status(404).json({ success: false, message: 'Group chat not found or permission denied' });
    }

    res.json({
      success: true,
      message: 'Group renamed successfully',
      data: updatedChat
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Add member to group
// @route   PUT /api/groups/:id/add
// @access  Private
export const addToGroup = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({ success: false, message: 'User ID is required' });
    }

    const group = await Conversation.findOne({ _id: id, isGroup: true });
    if (!group) {
      return res.status(404).json({ success: false, message: 'Group not found' });
    }

    // Only existing members can add
    if (!group.participants.some((p) => p.toString() === req.user._id.toString())) {
      return res.status(403).json({ success: false, message: 'You are not a member of this group' });
    }

    if (group.participants.some((p) => p.toString() === userId.toString())) {
      return res.status(400).json({ success: false, message: 'User is already a member of this group' });
    }

    const updatedGroup = await Conversation.findByIdAndUpdate(
      id,
      { $push: { participants: userId } },
      { new: true }
    )
      .populate('participants', '-password')
      .populate('groupAdmin', '-password');

    res.json({
      success: true,
      message: 'Member added to group',
      data: updatedGroup
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Remove member or leave group
// @route   PUT /api/groups/:id/remove
// @access  Private
export const removeFromGroup = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { userId } = req.body;

    const group = await Conversation.findOne({ _id: id, isGroup: true });
    if (!group) {
      return res.status(404).json({ success: false, message: 'Group not found' });
    }

    // Only group admin can remove other members; a user can always remove themselves (leave group)
    const isSelfLeaving = req.user._id.toString() === userId;
    const isAdmin = group.groupAdmin.toString() === req.user._id.toString();

    if (!isSelfLeaving && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Only the group admin can remove other members'
      });
    }

    // If admin is leaving and there are other participants, transfer adminship to another member
    let newAdmin = group.groupAdmin;
    if (isAdmin && isSelfLeaving) {
      const remainingParticipants = group.participants.filter(
        (p) => p.toString() !== userId
      );
      if (remainingParticipants.length > 0) {
        newAdmin = remainingParticipants[0];
      }
    }

    const updatedGroup = await Conversation.findByIdAndUpdate(
      id,
      {
        $pull: { participants: userId },
        ...(isAdmin && isSelfLeaving ? { groupAdmin: newAdmin } : {})
      },
      { new: true }
    )
      .populate('participants', '-password')
      .populate('groupAdmin', '-password');

    res.json({
      success: true,
      message: isSelfLeaving ? 'You left the group' : 'Member removed from group',
      data: updatedGroup
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get group details by ID
// @route   GET /api/groups/:id
// @access  Private
export const getGroupById = async (req, res, next) => {
  try {
    const group = await Conversation.findOne({
      _id: req.params.id,
      isGroup: true,
      participants: req.user._id
    })
      .populate('participants', '-password')
      .populate('groupAdmin', '-password');

    if (!group) {
      return res.status(404).json({ success: false, message: 'Group not found or access denied' });
    }

    res.json({
      success: true,
      data: group
    });
  } catch (error) {
    next(error);
  }
};
