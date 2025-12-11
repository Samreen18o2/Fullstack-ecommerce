import { NextRequest, NextResponse } from 'next/server';
import { addMessage } from '@/lib/messages';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // Basic validation
    if (!body.firstName || !body.lastName || !body.email || !body.subject || !body.message) {
      return NextResponse.json({ error: 'All fields are required.' }, { status: 400 });
    }

    // Store the message
    const storedMessage = addMessage({
      firstName: body.firstName,
      lastName: body.lastName,
      email: body.email,
      subject: body.subject,
      message: body.message
    });

    return NextResponse.json(
      { message: 'Message sent successfully!', messageId: storedMessage.id },
      { status: 200 }
    );
  } catch (error) {
    console.error('Contact form error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
