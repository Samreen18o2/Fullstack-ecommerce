export interface Message {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  subject: string;
  message: string;
  timestamp: string;
  replied: boolean;
  reply?: string;
}

// In-memory storage for messages (in production, use a database)
let messages: Message[] = [];

// Add a new message
export function addMessage(messageData: Omit<Message, 'id' | 'timestamp' | 'replied'>): Message {
  const message: Message = {
    id: Date.now().toString(),
    timestamp: new Date().toISOString(),
    replied: false,
    ...messageData
  };
  
  messages.push(message);
  console.log('Message stored:', message);
  return message;
}

// Get all messages
export function getAllMessages(): Message[] {
  return messages.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}

// Get a specific message by ID
export function getMessageById(id: string): Message | undefined {
  return messages.find(msg => msg.id === id);
}

// Mark a message as replied
export function markAsReplied(id: string, reply: string): boolean {
  const message = messages.find(msg => msg.id === id);
  if (message) {
    message.replied = true;
    message.reply = reply;
    return true;
  }
  return false;
}

// Delete a message
export function deleteMessage(id: string): boolean {
  const index = messages.findIndex(msg => msg.id === id);
  if (index !== -1) {
    messages.splice(index, 1);
    return true;
  }
  return false;
}
