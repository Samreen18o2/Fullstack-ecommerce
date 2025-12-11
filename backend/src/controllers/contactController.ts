import { Request, Response } from 'express';
import Message, { IMessage } from '../models/Message';
import { getIO } from '../socket';

export const submitContactForm = async (req: Request, res: Response) => {
  try {
    const { firstName, lastName, email, subject, message } = req.body;

    // Basic validation
    if (!firstName || !lastName || !email || !subject || !message) {
      return res.status(400).json({ error: 'All fields are required.' });
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Invalid email format' });
    }

    // Find or create conversation
    let conversationId: string | undefined;
    let existingConversation: IMessage | null = null;
    if (req.user?.id) {
      existingConversation = await Message.findOne({
        userId: req.user.id,
        email,
        status: { $ne: 'closed' }
      }).sort({ createdAt: -1 });
    }

    if (existingConversation) {
      conversationId = existingConversation.conversationId;
    }

    if (!conversationId) {
      conversationId = `conv_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    // Create message document
    const newMessage = await Message.create({
      conversationId,
      firstName,
      lastName,
      email,
      subject,
      message,
      status: 'pending',
      replied: false,
      adminReply: null,
      repliedAt: null,
      userId: req.user?.id || null
    });

    const plainMessage = newMessage.toObject({ virtuals: true });

    try {
      const io = getIO();
      const payload = {
        conversationId,
        message: plainMessage
      };

      io.to('admins').emit('message:new', payload);
      io.to('admins').emit('message:update', payload);

      if (plainMessage.userId) {
        io.to(`user:${String(plainMessage.userId)}`).emit('message:update', payload);
      }
    } catch (socketError) {
      console.warn('Socket emit failed:', socketError);
    }

    res.status(200).json({ 
      message: 'Message sent successfully!', 
      messageId: newMessage.id 
    });
  } catch (error) {
    console.error('Contact form error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getAllMessages = async (req: Request, res: Response) => {
  try {
    const allMessagesDocs = await Message.find().sort({ createdAt: 1 });
    const allMessages = allMessagesDocs.map(doc => doc.toObject({ virtuals: true }));

    // Group messages by conversationId
    const conversations: Record<string, typeof allMessages> = {};
    allMessages.forEach(msg => {
      if (!conversations[msg.conversationId]) {
        conversations[msg.conversationId] = [];
      }
      conversations[msg.conversationId].push(msg);
    });

    // Convert to array of conversations with messages
    const conversationList = Object.keys(conversations).map(convId => {
      const sortedMessages = conversations[convId].sort(
        (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );
      const latestMessage = sortedMessages[sortedMessages.length - 1];

      return {
        conversationId: convId,
        messages: sortedMessages,
        latestMessage,
        status: sortedMessages.some(msg => msg.status === 'replied') ? 'replied' : 'pending',
        customerInfo: {
          firstName: sortedMessages[0].firstName,
          lastName: sortedMessages[0].lastName,
          email: sortedMessages[0].email
        }
      };
    });

    // Sort conversations by latest message time
    conversationList.sort((a, b) => new Date(b.latestMessage.createdAt).getTime() - new Date(a.latestMessage.createdAt).getTime());
    
    console.log('=== ADMIN GET ALL MESSAGES DEBUG ===');
    console.log('Total conversations:', conversationList.length);
    console.log('Conversations:', conversationList.map(c => ({ 
      id: c.conversationId, 
      customer: `${c.customerInfo.firstName} ${c.customerInfo.lastName}`,
      messageCount: c.messages.length,
      status: c.status
    })));
    console.log('====================================');
    
    res
      .set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate')
      .set('Pragma', 'no-cache')
      .set('Expires', '0')
      .status(200)
      .json({ conversations: conversationList });
  } catch (error) {
    console.error('Error fetching messages:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getUserMessages = async (req: Request, res: Response) => {
  try {
    const { userId } = req.query;
    
    if (!userId) {
      return res.status(400).json({ error: 'User ID is required.' });
    }

    // Filter messages by user ID and group by conversation
    const userMessageDocs = await Message.find({ userId }).sort({ createdAt: 1 });
    const userMessages = userMessageDocs.map(doc => doc.toObject({ virtuals: true }));

    // Group messages by conversationId
    const conversations: Record<string, typeof userMessages> = {};
    userMessages.forEach(msg => {
      if (!conversations[msg.conversationId]) {
        conversations[msg.conversationId] = [];
      }
      conversations[msg.conversationId].push(msg);
    });

    // Convert to array of conversations with messages
    const conversationList = Object.keys(conversations).map(convId => {
      const sortedMessages = conversations[convId].sort(
        (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );

      return {
        conversationId: convId,
        messages: sortedMessages,
        latestMessage: sortedMessages[sortedMessages.length - 1],
        status: sortedMessages.some(msg => msg.status === 'replied') ? 'replied' : 'pending'
      };
    });

    // Sort conversations by latest message time
    conversationList.sort((a, b) => new Date(b.latestMessage.createdAt).getTime() - new Date(a.latestMessage.createdAt).getTime());
    
    res
      .set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate')
      .set('Pragma', 'no-cache')
      .set('Expires', '0')
      .status(200)
      .json({ conversations: conversationList });
  } catch (error) {
    console.error('Error fetching user messages:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const replyToMessage = async (req: Request, res: Response) => {
  try {
    const { messageId, customerEmail, subject, replyText } = req.body;

    if (!messageId || !customerEmail || !subject || !replyText) {
      return res.status(400).json({ error: 'All reply fields are required.' });
    }

    // Find the original message
    const originalMessage = await Message.findById(messageId);
    if (!originalMessage) {
      return res.status(404).json({ error: 'Message not found.' });
    }

    // Update the original message with admin reply
    originalMessage.replied = true;
    originalMessage.status = 'replied';
    originalMessage.adminReply = replyText;
    originalMessage.repliedAt = new Date();
    await originalMessage.save();

    const plainReply = originalMessage.toObject({ virtuals: true });

    try {
      const io = getIO();
      const payload = {
        conversationId: originalMessage.conversationId,
        message: plainReply
      };

      io.to('admins').emit('message:reply', payload);
      io.to('admins').emit('message:update', payload);

      if (plainReply.userId) {
        const userRoom = `user:${String(plainReply.userId)}`;
        io.to(userRoom).emit('message:reply', payload);
        io.to(userRoom).emit('message:update', payload);
      }
    } catch (socketError) {
      console.warn('Socket emit failed:', socketError);
    }

    res.status(200).json({ message: 'Reply sent successfully!' });
  } catch (error) {
    console.error('Reply error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
