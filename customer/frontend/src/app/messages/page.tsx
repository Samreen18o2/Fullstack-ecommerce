'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { io, Socket } from 'socket.io-client';
import { markCustomerMessagesViewed } from '@/utils/messageReadTracker';

interface Message {
  id: string;
  conversationId: string;
  firstName: string;
  lastName: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
  replied: boolean;
  adminReply?: string | null;
  repliedAt?: string | null;
  status: string;
  userId?: string | null;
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

export default function CustomerMessagesPage() {
  const { user, isLoading } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [replyInputs, setReplyInputs] = useState<Record<string, string>>({});
  const [replyStatuses, setReplyStatuses] = useState<
    Record<string, { status: 'idle' | 'success' | 'error'; message: string }>
  >({});
  const [replySubmitting, setReplySubmitting] = useState<Record<string, boolean>>({});

  const fetchUserMessages = useCallback(async () => {
    if (!user?.id) return;

    setIsLoadingMessages(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/contact/messages?userId=${user.id}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Cache-Control': 'no-cache'
        },
        cache: 'no-store'
      });

      if (response.ok) {
        const data = await response.json();
        const nextConversations = normalizeConversations(data.conversations || []);
        setConversations(nextConversations);
        if (nextConversations.length > 0) {
          const latestTimestamp = new Date(nextConversations[0].latestMessage.createdAt).getTime();
          markCustomerMessagesViewed(latestTimestamp);
        } else {
          markCustomerMessagesViewed();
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
      } else {
        // Handle non-200 responses gracefully
        console.error('Failed to fetch messages:', response.status, response.statusText);
      }
    } catch (error: any) {
      // Only log network errors, don't throw
      if (error.name === 'TypeError' && error.message === 'Failed to fetch') {
        console.warn('Unable to connect to server. Backend may not be running.');
      } else {
        console.error('Failed to fetch messages:', error);
      }
    } finally {
      setIsLoadingMessages(false);
    }
  }, [user?.id]);
  useEffect(() => {
    if (!selectedConversation) return;
    const timestamp = new Date(selectedConversation.latestMessage.createdAt).getTime();
    markCustomerMessagesViewed(timestamp);
  }, [selectedConversation]);


  useEffect(() => {
    if (!user?.id) return;
    fetchUserMessages();
  }, [user?.id]); // Only depend on user.id, not the whole user object

  useEffect(() => {
    if (!user?.id) return;
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (!token) return;

    const socket: Socket = io(SOCKET_URL, {
      auth: { token },
      withCredentials: true,
      reconnection: true,
      timeout: 10000
    });

    const handleRealtimeUpdate = () => {
      // Use a ref or check loading state before fetching
      fetchUserMessages();
    };

    socket.on('message:update', handleRealtimeUpdate);
    socket.on('message:reply', handleRealtimeUpdate);

    socket.on('connect_error', (err) => {
      console.error('Socket connection error:', err);
    });

    return () => {
      socket.off('message:update', handleRealtimeUpdate);
      socket.off('message:reply', handleRealtimeUpdate);
      socket.disconnect();
    };
  }, [user?.id, fetchUserMessages]); // Include fetchUserMessages but it's stable now

  const handleConversationReply = async (conversation: Conversation) => {
    if (!user) {
      setReplyStatuses(prev => ({
        ...prev,
        [conversation.conversationId]: { status: 'error', message: 'Please log in to reply.' }
      }));
      return;
    }

    const replyText = replyInputs[conversation.conversationId]?.trim();
    if (!replyText) {
      setReplyStatuses(prev => ({
        ...prev,
        [conversation.conversationId]: { status: 'error', message: 'Reply cannot be empty.' }
      }));
      return;
    }

    setReplySubmitting(prev => ({ ...prev, [conversation.conversationId]: true }));
    setReplyStatuses(prev => ({
      ...prev,
      [conversation.conversationId]: { status: 'idle', message: '' }
    }));

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/contact`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` })
        },
        body: JSON.stringify({
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          subject: conversation.latestMessage.subject,
          message: replyText
        })
      });

      const result = await response.json();

      if (response.ok) {
        setReplyStatuses(prev => ({
          ...prev,
          [conversation.conversationId]: { status: 'success', message: result.message }
        }));
        setReplyInputs(prev => ({ ...prev, [conversation.conversationId]: '' }));
        fetchUserMessages();
      } else {
        setReplyStatuses(prev => ({
          ...prev,
          [conversation.conversationId]: { status: 'error', message: result.error || 'Failed to send reply.' }
        }));
      }
    } catch (error) {
      setReplyStatuses(prev => ({
        ...prev,
        [conversation.conversationId]: { status: 'error', message: 'Failed to send reply. Please try again.' }
      }));
    } finally {
      setReplySubmitting(prev => ({ ...prev, [conversation.conversationId]: false }));
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center px-4">
        <div className="max-w-md w-full text-center border border-gray-200 rounded-xl p-8 bg-white shadow-sm">
          <h1 className="text-3xl font-serif font-light text-gray-900 mb-4">Customer Messages</h1>
          <p className="text-gray-600 mb-6">
            Please log in to view your past conversations with our support team.
          </p>
          <div className="flex justify-center space-x-4">
            <Link href="/auth/login" className="px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800">
              Sign In
            </Link>
            <Link href="/auth/register" className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">
              Create Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8 space-y-4 sm:space-y-0">
          <div>
            <h1 className="text-3xl font-serif font-light text-gray-900 mb-2">Your Support Conversations</h1>
            <p className="text-gray-600">Keep track of responses and continue chatting with our team.</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <Link
              href="/contact"
              className="px-4 py-2 border border-gray-200 rounded-lg text-gray-700 hover:bg-gray-50 text-sm font-medium text-center"
            >
              Back to Contact Form
            </Link>
            <button
              onClick={fetchUserMessages}
              disabled={isLoadingMessages}
              className="px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium"
            >
              {isLoadingMessages ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1">
            <div className="bg-white border border-gray-200 rounded-lg">
              <div className="p-4 border-b border-gray-200">
                <h2 className="text-lg font-medium text-gray-900">Conversations</h2>
              </div>
              <div className="max-h-[28rem] overflow-y-auto">
                {conversations.length === 0 ? (
                  <div className="p-6 text-center text-gray-500">
                    <p>No conversations yet. Submit a message from the contact page.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-gray-200">
                    {conversations.map(conversation => (
                      <button
                        key={conversation.conversationId}
                        className={`w-full text-left p-4 transition-colors ${
                          selectedConversation?.conversationId === conversation.conversationId
                            ? 'bg-gray-50 border-l-4 border-gray-900'
                            : 'hover:bg-gray-50'
                        }`}
                        onClick={() => setSelectedConversation(conversation)}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900 truncate">
                              {conversation.latestMessage.subject}
                            </p>
                            <p className="text-xs text-gray-500">
                              Updated {new Date(conversation.latestMessage.createdAt).toLocaleString()}
                            </p>
                          </div>
                          <span
                            className={`ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                              conversation.status === 'replied'
                                ? 'bg-green-100 text-green-800'
                                : 'bg-yellow-100 text-yellow-800'
                            }`}
                          >
                            {conversation.status === 'replied' ? 'Replied' : 'Pending'}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="lg:col-span-2">
            {selectedConversation ? (
              <div className="bg-white border border-gray-200 rounded-lg">
                <div className="p-6">
                  <div className="mb-6">
                    <p className="text-sm text-gray-500 mb-1">Subject</p>
                    <h2 className="text-xl font-medium text-gray-900">{selectedConversation.latestMessage.subject}</h2>
                  </div>

                  <div className="space-y-4 mb-6">
                    {selectedConversation.messages.map((message, index) => (
                      <div key={index} className="space-y-3">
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

                        {message.adminReply && (
                          <div className="p-4 rounded-lg bg-blue-50 border-l-4 border-blue-400 ml-4">
                            <div className="flex items-start justify-between mb-2">
                              <div className="flex items-center space-x-2">
                                <span className="text-sm font-medium text-blue-800">
                                  Admin Support
                                </span>
                                <span className="text-xs text-blue-600">
                                  {new Date(message.repliedAt || message.createdAt).toLocaleDateString()} at {new Date(message.repliedAt || message.createdAt).toLocaleTimeString()}
                                </span>
                              </div>
                            </div>
                            <p className="text-sm whitespace-pre-wrap text-blue-800">
                              {message.adminReply}
                            </p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="border-t border-gray-200 pt-4">
                    <h3 className="text-sm font-medium text-gray-900 mb-2">Reply to our support team</h3>
                    <textarea
                      rows={4}
                      value={replyInputs[selectedConversation.conversationId] || ''}
                      onChange={(e) =>
                        setReplyInputs(prev => ({
                          ...prev,
                          [selectedConversation.conversationId]: e.target.value
                        }))
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-gray-900 text-sm"
                      placeholder="Write your reply..."
                    ></textarea>

                    {replyStatuses[selectedConversation.conversationId]?.status === 'success' && (
                      <div className="mt-2 p-2 bg-green-50 border border-green-200 rounded">
                        <p className="text-xs text-green-800">{replyStatuses[selectedConversation.conversationId]?.message}</p>
                      </div>
                    )}

                    {replyStatuses[selectedConversation.conversationId]?.status === 'error' && (
                      <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded">
                        <p className="text-xs text-red-800">{replyStatuses[selectedConversation.conversationId]?.message}</p>
                      </div>
                    )}

                    <button
                      onClick={() => handleConversationReply(selectedConversation)}
                      disabled={replySubmitting[selectedConversation.conversationId]}
                      className="mt-3 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-gray-900 hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-900 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {replySubmitting[selectedConversation.conversationId] ? 'Sending...' : 'Send Reply'}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white border border-gray-200 rounded-lg p-10 text-center">
                <svg className="w-12 h-12 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
                <p className="text-gray-500">Select a conversation to view messages and reply.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

