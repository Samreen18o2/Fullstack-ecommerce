import { NextRequest, NextResponse } from 'next/server';
import { markAsReplied } from '@/lib/messages';

export async function POST(req: NextRequest) {
  try {
    const { messageId, customerEmail, subject, replyText } = await req.json();

    if (!messageId || !customerEmail || !subject || !replyText) {
      return NextResponse.json({ error: 'All reply fields are required.' }, { status: 400 });
    }

    // Mark the message as replied
    const success = markAsReplied(messageId, replyText);

    if (success) {
      return NextResponse.json({ message: 'Reply sent successfully!' }, { status: 200 });
    } else {
      return NextResponse.json({ error: 'Message not found.' }, { status: 404 });
    }
  } catch (error) {
    console.error('API Reply Error:', error);
    return NextResponse.json({ error: 'Failed to send reply. Please try again.' }, { status: 500 });
  }
}
