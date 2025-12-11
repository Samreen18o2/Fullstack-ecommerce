import { NextRequest, NextResponse } from 'next/server';
import { getAllMessages } from '@/lib/messages';

export async function GET(request: NextRequest) {
  try {
    const messages = getAllMessages();
    return NextResponse.json({ messages }, { status: 200 });
  } catch (error) {
    console.error('Error fetching messages:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
