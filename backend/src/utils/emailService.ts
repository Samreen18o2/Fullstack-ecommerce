import nodemailer from 'nodemailer';

// Email configuration
const createTransporter = () => {
  // Gmail SMTP configuration
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER || process.env.GMAIL_USER,
      pass: process.env.EMAIL_PASSWORD || process.env.GMAIL_APP_PASSWORD, // Use App Password for Gmail
    },
  });
};

interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export const sendEmail = async (options: SendEmailOptions): Promise<{ success: boolean; error?: string }> => {
  try {
    // Skip email sending if email credentials are not configured
    if (!process.env.EMAIL_USER && !process.env.GMAIL_USER) {
      const errorMsg = 'Email service not configured. Please set EMAIL_USER/GMAIL_USER and EMAIL_PASSWORD/GMAIL_APP_PASSWORD in .env file.';
      console.warn(errorMsg);
      return { success: false, error: errorMsg };
    }

    if (!process.env.EMAIL_PASSWORD && !process.env.GMAIL_APP_PASSWORD) {
      const errorMsg = 'Email password not configured. Please set EMAIL_PASSWORD or GMAIL_APP_PASSWORD in .env file.';
      console.warn(errorMsg);
      return { success: false, error: errorMsg };
    }

    const transporter = createTransporter();

    const fromEmail = process.env.EMAIL_FROM || process.env.EMAIL_USER || process.env.GMAIL_USER;
    const mailOptions = {
      from: fromEmail,
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text || options.html.replace(/<[^>]*>/g, ''), // Plain text fallback
    };

    console.log(`Attempting to send email to: ${options.to}`);
    console.log(`From: ${fromEmail}`);
    
    const info = await transporter.sendMail(mailOptions);
    console.log('Email sent successfully!');
    console.log('Message ID:', info.messageId);
    console.log('Response:', info.response);
    return { success: true };
  } catch (error: any) {
    const errorMsg = error.message || 'Unknown error occurred';
    console.error('Error sending email:', errorMsg);
    console.error('Full error:', error);
    
    // Provide more specific error messages
    if (error.code === 'EAUTH') {
      return { success: false, error: 'Email authentication failed. Please check your email credentials.' };
    }
    if (error.code === 'ECONNECTION') {
      return { success: false, error: 'Failed to connect to email server. Please check your internet connection.' };
    }
    
    return { success: false, error: errorMsg };
  }
};

export const sendAccountUnblockedEmail = async (
  userEmail: string,
  userName: string
): Promise<{ success: boolean; error?: string }> => {
  const subject = 'Account Access Restored - ShopMart';
  
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Account Access Restored</title>
    </head>
    <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
        <h1 style="color: #28a745; margin: 0;">Account Access Restored</h1>
      </div>
      
      <div style="background-color: #ffffff; padding: 20px; border-radius: 8px; border: 1px solid #e0e0e0;">
        <p>Dear ${userName},</p>
        
        <p>We are pleased to inform you that your account access has been restored.</p>
        
        <p>You can now log in to your ShopMart account and continue shopping. We apologize for any inconvenience this may have caused.</p>
        
        <div style="background-color: #e8f5e9; padding: 15px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #28a745;">
          <p style="margin: 0;"><strong>What this means:</strong></p>
          <ul style="margin: 10px 0; padding-left: 20px;">
            <li>Your account is now active</li>
            <li>You can log in and make purchases</li>
            <li>All your previous data is intact</li>
          </ul>
        </div>
        
        <p>If you have any questions or concerns, please don't hesitate to contact our support team.</p>
        
        <p>Thank you for your patience and understanding.</p>
        
        <p>Best regards,<br>
        <strong>ShopMart Support Team</strong></p>
      </div>
      
      <div style="margin-top: 20px; padding: 15px; background-color: #f8f9fa; border-radius: 8px; text-align: center; font-size: 12px; color: #666;">
        <p style="margin: 0;">This is an automated message. Please do not reply to this email.</p>
        <p style="margin: 5px 0 0 0;">For support, contact: <a href="mailto:admin@shopmart.com" style="color: #007bff;">admin@shopmart.com</a></p>
      </div>
    </body>
    </html>
  `;

  return sendEmail({
    to: userEmail,
    subject,
    html,
  });
};

