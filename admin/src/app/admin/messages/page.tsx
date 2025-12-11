'use client';

import { useEffect, useState, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuth } from '@/contexts/AuthContext';
import toast from 'react-hot-toast';
import { markAdminMessagesViewed } from '@/utils/messageReadTracker';

interface Message {
  id: string;
  conversationId: string;
  firstName: string;
  lastName: string;
  email: string;
  subject: string;
  message: string;
  timestamp: string;
  createdAt: string;
  replied: boolean;
  reply?: string;
  adminReply?: string;
  repliedAt?: string;
  status: string;
}

interface Conversation {
  conversationId: string;
  messages: Message[];
  latestMessage: Message;
  status: string;
  customerInfo: {
    firstName: string;
    lastName: string;
    email: string;
  };
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
const SOCKET_URL =
  process.env.NEXT_PUBLIC_SOCKET_URL ||
  API_BASE_URL.replace(/\/api$/, '');

const normalizeConversations = (input: Conversation[]): Conversation[] => {
  return input
    .map((conv) => {
      const sortedMessages = [...(conv.messages || [])].sort(
        (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );
      const latestMessage = sortedMessages[sortedMessages.length - 1] || conv.latestMessage;
      return {
        ...conv,
        messages: sortedMessages,
        latestMessage: latestMessage || conv.latestMessage
      };
    })
    .sort(
      (a, b) =>
        new Date(b.latestMessage.createdAt).getTime() -
        new Date(a.latestMessage.createdAt).getTime()
    );
};

interface SocketPayload {
  conversationId: string;
  message: Message;
}

const mergeConversationUpdate = (
  conversations: Conversation[],
  payload: SocketPayload
): Conversation[] => {
  const cloned = [...conversations];
  const targetIndex = cloned.findIndex(conv => conv.conversationId === payload.conversationId);

  if (targetIndex > -1) {
    const existing = { ...cloned[targetIndex] };
    const messages = [...existing.messages];
    const msgIndex = messages.findIndex(msg => msg.id === payload.message.id);

    if (msgIndex > -1) {
      messages[msgIndex] = payload.message;
    } else {
      messages.push(payload.message);
    }

    messages.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    existing.messages = messages;
    existing.latestMessage = messages[messages.length - 1];
    existing.status = messages.some(msg => msg.status === 'replied') ? 'replied' : 'pending';
    cloned[targetIndex] = existing;
  } else {
    cloned.push({
      conversationId: payload.conversationId,
      messages: [payload.message],
      latestMessage: payload.message,
      status: payload.message.status || 'pending',
      customerInfo: {
        firstName: payload.message.firstName,
        lastName: payload.message.lastName,
        email: payload.message.email
      }
    });
  }

  return normalizeConversations(cloned);
};

export default function AdminMessagesPage() {
  const { token, user } = useAuth();
  const [socketConnected, setSocketConnected] = useState(false);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [replyText, setReplyText] = useState('');
  const [isReplying, setIsReplying] = useState(false);
  const [replyStatus, setReplyStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [replyMessage, setReplyMessage] = useState('');
  const [conversationReplies, setConversationReplies] = useState<Record<string, string>>({});
  const [conversationReplyStatus, setConversationReplyStatus] = useState<Record<string, { status: 'idle' | 'success' | 'error'; message: string }>>({});
  const [conversationReplyLoading, setConversationReplyLoading] = useState<Record<string, boolean>>({});

  const fetchMessages = useCallback(async () => {
    if (!token || !user?.id) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`${API_BASE_URL}/contact/admin/messages`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Cache-Control': 'no-cache'
        },
        cache: 'no-store'
      });
      
      if (!response.ok) {
        // Handle network errors gracefully
        if (response.status === 0 || !response.status) {
          // Network error (backend not running)
          setError('Unable to connect to the server. Please ensure the backend is running.');
          return;
        }
        setError(`Failed to fetch conversations: ${response.status} ${response.statusText}`);
        return;
      }
      const data = await response.json();
      const nextConversations = normalizeConversations(data.conversations || []);
      setConversations(nextConversations);
      if (nextConversations.length > 0) {
        const latestTimestamp = new Date(nextConversations[0].latestMessage.createdAt).getTime();
        markAdminMessagesViewed(latestTimestamp);
      } else {
        markAdminMessagesViewed();
      }
      setSelectedConversation((prev) => {
        if (!nextConversations.length) {
          return null;
        }

        if (!prev) {
          return nextConversations[0];
        }

        return (
          nextConversations.find(
            (conv) => conv.conversationId === prev.conversationId
          ) || nextConversations[0]
        );
      });
    } catch (err: any) {
      // Only log in development mode to reduce console noise
      if (process.env.NODE_ENV === 'development') {
        if (err.name === 'TypeError' && err.message === 'Failed to fetch') {
          console.warn('Backend server may not be running');
        } else {
          console.error('Error fetching conversations:', err);
        }
      }
      setError(err.message || 'Failed to load messages. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [token, user?.id]);
  useEffect(() => {
    if (!selectedConversation) return;
    const timestamp = new Date(selectedConversation.latestMessage.createdAt).getTime();
    markAdminMessagesViewed(timestamp);
  }, [selectedConversation]);


  useEffect(() => {
    if (!token || !user?.id) return;
    fetchMessages();
  }, [token, user?.id]); // Only depend on token and user.id, not the whole fetchMessages callback

  useEffect(() => {
    if (!token || !user?.id) return;

    const socket: Socket = io(SOCKET_URL, {
      auth: { token },
      withCredentials: true,
      reconnection: true,
      timeout: 10000
    });

    const applyIncomingPayload = (payload: SocketPayload) => {
      let updatedList: Conversation[] = [];

      setConversations(prev => {
        updatedList = mergeConversationUpdate(prev, payload);
        return updatedList;
      });

      setSelectedConversation(prev => {
        if (!prev) return prev;
        if (!updatedList.length) {
          return null;
        }
        return updatedList.find(conv => conv.conversationId === prev.conversationId) || prev;
      });
    };

    const handleRealtimeUpdate = (payload: SocketPayload) => {
      applyIncomingPayload(payload);
    };

    const handleNewMessage = (payload: SocketPayload) => {
      applyIncomingPayload(payload);
      toast.success(`New message from ${payload.message.firstName}`);
    };

    socket.on('message:new', handleNewMessage);
    socket.on('message:update', handleRealtimeUpdate);
    socket.on('message:reply', handleRealtimeUpdate);
    socket.on('connect', () => setSocketConnected(true));
    socket.on('disconnect', () => setSocketConnected(false));

    socket.on('connect_error', (err) => {
      console.error('Socket connection error:', err);
    });

    return () => {
      socket.off('message:new', handleNewMessage);
      socket.off('message:update', handleRealtimeUpdate);
      socket.off('message:reply', handleRealtimeUpdate);
      socket.off('connect');
      socket.off('disconnect');
      socket.disconnect();
    };
  }, [token, user?.id]); // Only depend on token and user.id, not fetchMessages

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedConversation || !replyText.trim()) return;

    const targetCustomerMessage = [...selectedConversation.messages]
      .reverse()
      .find(msg => !msg.adminReply);

    const messageId = targetCustomerMessage?.id || selectedConversation.latestMessage.id;
    if (!messageId) {
      setReplyStatus('error');
      setReplyMessage('Unable to find the customer message to reply to.');
      return;
    }

    setIsReplying(true);
    setReplyStatus('idle');

    if (!token) return;

    try {
      const response = await fetch(`${API_BASE_URL}/contact/reply`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messageId,
          customerEmail: selectedConversation.customerInfo.email,
          subject: selectedConversation.latestMessage.subject,
          replyText: replyText,
        }),
      });

      const result = await response.json();

      if (response.ok) {
        setReplyStatus('success');
        setReplyMessage(result.message);
        setReplyText('');
        // Refresh conversations to get updated data
        fetchMessages();
      } else {
        setReplyStatus('error');
        setReplyMessage(result.error);
      }
    } catch (err: any) {
      // Only log in development mode
      if (process.env.NODE_ENV === 'development') {
        console.error('Error sending reply:', err);
      }
      setReplyStatus('error');
      setReplyMessage(err.message || 'Failed to send reply. Please try again.');
    } finally {
      setIsReplying(false);
    }
  };

  const handleConversationReply = async (conversation: Conversation, customerMessageId: string) => {
    const replyBody = conversationReplies[conversation.conversationId]?.trim();
    if (!replyBody) {
      setConversationReplyStatus(prev => ({
        ...prev,
        [conversation.conversationId]: { status: 'error', message: 'Reply cannot be empty.' }
      }));
      return;
    }

    setConversationReplyLoading(prev => ({ ...prev, [conversation.conversationId]: true }));
    setConversationReplyStatus(prev => ({
      ...prev,
      [conversation.conversationId]: { status: 'idle', message: '' }
    }));

    if (!token) return;

    try {
      const response = await fetch(`${API_BASE_URL}/contact/reply`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messageId: customerMessageId,
          customerEmail: conversation.customerInfo.email,
          subject: conversation.latestMessage.subject,
          replyText: replyBody,
        }),
      });

      const result = await response.json();

      if (response.ok) {
        setConversationReplyStatus(prev => ({
          ...prev,
          [conversation.conversationId]: { status: 'success', message: result.message }
        }));
        setConversationReplies(prev => ({
          ...prev,
          [conversation.conversationId]: ''
        }));
        fetchMessages();
      } else {
        setConversationReplyStatus(prev => ({
          ...prev,
          [conversation.conversationId]: { status: 'error', message: result.error }
        }));
      }
    } catch (err: any) {
      // Only log in development mode
      if (process.env.NODE_ENV === 'development') {
        console.error('Error sending conversation reply:', err);
      }
      setConversationReplyStatus(prev => ({
        ...prev,
        [conversation.conversationId]: { 
          status: 'error', 
          message: err.message || 'Failed to send reply. Please try again.' 
        }
      }));
    } finally {
      setConversationReplyLoading(prev => ({ ...prev, [conversation.conversationId]: false }));
    }
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto mb-4"></div>
        <p className="text-gray-600">Loading messages...</p>
      </div>
    </div>
  );

  if (error) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <div className="text-red-500 mb-4">
          <svg className="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
        </div>
        <p className="text-red-600 mb-4">Error: {error}</p>
        <button 
          onClick={fetchMessages}
          className="bg-gray-900 text-white px-4 py-2 rounded-lg hover:bg-gray-800 transition-colors cursor-pointer"
        >
          Try Again
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-white py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-serif font-light text-gray-900 mb-2">Customer Messages</h1>
              <p className="text-gray-600">Manage and reply to customer inquiries</p>
            </div>
            <button
              onClick={fetchMessages}
              className="bg-gray-900 text-white px-4 py-2 rounded-lg hover:bg-gray-800 transition-colors cursor-pointer"
            >
              Refresh
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Messages List */}
          <div className="lg:col-span-1">
            <div className="bg-white border border-gray-200 rounded-lg">
              <div className="p-4 border-b border-gray-200">
                <h2 className="text-lg font-medium text-gray-900">All Messages</h2>
              </div>
              <div className="max-h-96 overflow-y-auto">
                {conversations.length === 0 ? (
                  <div className="p-4 text-center text-gray-500">
                    <svg className="w-8 h-8 mx-auto mb-2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                    </svg>
                    <p>No conversations yet</p>
                  </div>
                ) : (
                  <div className="divide-y divide-gray-200">
                    {conversations.map((conversation) => (
                      <div
                        key={conversation.conversationId}
                        className={`p-4 cursor-pointer hover:bg-gray-50 transition-colors ${
                          selectedConversation?.conversationId === conversation.conversationId ? 'bg-gray-50 border-l-4 border-gray-900' : ''
                        }`}
                        onClick={() => setSelectedConversation(conversation)}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900 truncate">
                              {conversation.customerInfo.firstName} {conversation.customerInfo.lastName}
                            </p>
                            <p className="text-sm text-gray-500 truncate">{conversation.latestMessage.subject}</p>
                            <p className="text-xs text-gray-400 mt-1">
                              {conversation.messages.length} message{conversation.messages.length > 1 ? 's' : ''} • {new Date(conversation.latestMessage.createdAt).toLocaleString()}
                            </p>
                          </div>
                          <div className="ml-2 flex-shrink-0">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              conversation.status === 'replied'
                                ? 'bg-green-100 text-green-800' 
                                : 'bg-yellow-100 text-yellow-800'
                            }`}>
                              {conversation.status === 'replied' ? 'Replied' : 'Pending'}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Conversation Details */}
          <div className="lg:col-span-2">
            {selectedConversation ? (
              <div className="bg-white border border-gray-200 rounded-lg">
                <div className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="text-lg font-medium text-gray-900">
                        {selectedConversation.customerInfo.firstName} {selectedConversation.customerInfo.lastName}
                      </h3>
                      <p className="text-sm text-gray-500">{selectedConversation.customerInfo.email}</p>
                    </div>
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      selectedConversation.status === 'replied'
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-yellow-100 text-yellow-800'
                    }`}>
                      {selectedConversation.status === 'replied' ? 'Replied' : 'Pending'}
                    </span>
                  </div>

                  <div className="mb-6">
                    <h4 className="text-sm font-medium text-gray-900 mb-2">Subject</h4>
                    <p className="text-gray-700">{selectedConversation.latestMessage.subject}</p>
                  </div>

                  {/* Conversation Messages */}
                  <div className="mb-6">
                    <h4 className="text-sm font-medium text-gray-900 mb-4">Conversation</h4>
                    <div className="space-y-4">
                      {selectedConversation.messages.map((message, index) => (
                        <div key={index} className="space-y-3">
                          {/* Customer Message */}
                          <div className="p-4 rounded-lg bg-gray-50">
                            <div className="flex items-start justify-between mb-2">
                              <div className="flex items-center space-x-2">
                                <span className="text-sm font-medium text-gray-800">
                                  {message.firstName} {message.lastName}
                                </span>
                                <span className="text-xs text-gray-500">
                                  {new Date(message.createdAt).toLocaleDateString()} at {new Date(message.createdAt).toLocaleTimeString()}
                                </span>
                              </div>
                            </div>
                            <p className="text-sm whitespace-pre-wrap text-gray-700">
                              {message.message}
                            </p>
                          </div>
                          
                          {/* Admin Reply (if exists) */}
                          {message.adminReply && (
                            <div className="p-4 rounded-lg bg-blue-50 border-l-4 border-blue-400 ml-4">
                              <div className="flex items-start justify-between mb-2">
                                <div className="flex items-center space-x-2">
                                  <span className="text-sm font-medium text-blue-800">
                                    Admin Support
                                  </span>
                                  <span className="text-xs text-blue-600">
                                    {new Date(message.repliedAt).toLocaleDateString()} at {new Date(message.repliedAt).toLocaleTimeString()}
                                  </span>
                                </div>
                              </div>
                              <p className="text-sm whitespace-pre-wrap text-blue-700">
                                {message.adminReply}
                              </p>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  <form onSubmit={handleReply} className="space-y-4">
                    <div>
                      <label htmlFor="reply" className="block text-sm font-medium text-gray-700 mb-2">
                        Your Reply
                      </label>
                      <textarea
                        id="reply"
                        name="reply"
                        rows={4}
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-gray-900"
                        placeholder="Type your reply here..."
                        required
                      ></textarea>
                    </div>
                    
                    {replyStatus === 'success' && (
                      <div className="p-3 bg-green-50 border border-green-200 rounded-md">
                        <p className="text-green-800 text-sm">{replyMessage}</p>
                      </div>
                    )}
                    
                    {replyStatus === 'error' && (
                      <div className="p-3 bg-red-50 border border-red-200 rounded-md">
                        <p className="text-red-800 text-sm">{replyMessage}</p>
                      </div>
                    )}

                    <div className="flex space-x-3">
                      <button
                        type="submit"
                        disabled={isReplying}
                        className="bg-gray-900 text-white px-4 py-2 rounded-md hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                      >
                        {isReplying ? 'Sending Reply...' : 'Send Reply'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedConversation(null)}
                        className="bg-gray-200 text-gray-800 px-4 py-2 rounded-md hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            ) : (
              <div className="bg-white border border-gray-200 rounded-lg p-8 text-center">
                <svg className="w-12 h-12 mx-auto mb-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
                <p className="text-gray-500">Select a message to view details and reply</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
