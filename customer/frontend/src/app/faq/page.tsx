'use client';

import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

interface FAQItem {
  question: string;
  answer: string;
}

const faqData: FAQItem[] = [
  {
    question: 'How do I place an order?',
    answer: 'Placing an order is easy! Simply browse our products, add items to your cart, and proceed to checkout. You\'ll need to create an account or sign in, provide your shipping address, and complete the payment. You\'ll receive an order confirmation email once your order is placed.'
  },
  {
    question: 'What payment methods do you accept?',
    answer: 'We accept all major credit cards (Visa, Mastercard, American Express), debit cards, PayPal, and Cash on Delivery (COD) for eligible orders. All payments are processed securely through our encrypted payment gateway.'
  },
  {
    question: 'How long does shipping take?',
    answer: 'Standard shipping takes 5-7 business days. We also offer express shipping (2-3 business days) and overnight shipping (next business day) for faster delivery. Processing time is 1-2 business days before your order ships.'
  },
  {
    question: 'Can I track my order?',
    answer: 'Yes! Once your order ships, you\'ll receive a shipping confirmation email with a tracking number. You can use this number to track your package in real-time through the carrier\'s website or your account dashboard.'
  },
  {
    question: 'What is your return policy?',
    answer: 'We offer a 30-day return policy from the date of delivery. Items must be in their original condition with tags attached. You can initiate a return through your account dashboard or by contacting customer service. Refunds are processed within 5-7 business days after we receive your return.'
  },
  {
    question: 'Do you ship internationally?',
    answer: 'Currently, we only ship within the United States. International shipping options may be available in the future. Please contact our customer service team if you have specific international shipping inquiries.'
  },
  {
    question: 'How do I change or cancel my order?',
    answer: 'If you need to change or cancel your order, please contact us as soon as possible. We can modify or cancel orders that haven\'t been processed yet. Once an order is in processing or has shipped, you\'ll need to use our return process.'
  },
  {
    question: 'What if I receive a damaged or incorrect item?',
    answer: 'We\'re sorry for any inconvenience! Please contact our customer service team within 48 hours of delivery. We\'ll arrange for a replacement or full refund, including return shipping costs. Please include photos of the damaged item if possible.'
  },
  {
    question: 'How do I create an account?',
    answer: 'Click on "Sign Up" in the top right corner of our website. You\'ll need to provide your name, email address, and create a password. Once registered, you can track orders, save addresses, and enjoy a faster checkout experience.'
  },
  {
    question: 'Can I modify my shipping address after placing an order?',
    answer: 'If your order hasn\'t been processed yet, you can contact customer service to update your shipping address. Once the order is in processing or has shipped, we cannot change the address. In this case, you may need to use the return process.'
  },
  {
    question: 'Do you offer gift wrapping?',
    answer: 'Currently, we don\'t offer gift wrapping services. However, all items are carefully packaged to ensure they arrive in perfect condition. You can add a gift message during checkout that will be included with your order.'
  },
  {
    question: 'How do I contact customer service?',
    answer: 'You can reach our customer service team through our contact page, by email, or through the live chat feature on our website. Our team is available Monday through Friday, 9 AM to 6 PM EST. We typically respond within 24 hours.'
  }
];

export default function FAQPage() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggleFAQ = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <div className="min-h-screen bg-gray-50 py-16">
        <div className="max-w-4xl mx-auto px-6">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 md:p-12">
            <h1 className="text-4xl font-serif font-semibold text-gray-900 mb-4">Frequently Asked Questions</h1>
            <p className="text-lg text-gray-600 mb-12">
              Find answers to common questions about shopping, shipping, returns, and more.
            </p>

            <div className="space-y-4">
              {faqData.map((faq, index) => (
                <div
                  key={index}
                  className="border border-gray-200 rounded-lg overflow-hidden"
                >
                  <button
                    onClick={() => toggleFAQ(index)}
                    className="w-full px-6 py-4 text-left flex items-center justify-between hover:bg-gray-50 transition-colors"
                  >
                    <span className="font-semibold text-gray-900 pr-4">{faq.question}</span>
                    {openIndex === index ? (
                      <ChevronUp className="h-5 w-5 text-gray-500 flex-shrink-0" />
                    ) : (
                      <ChevronDown className="h-5 w-5 text-gray-500 flex-shrink-0" />
                    )}
                  </button>
                  {openIndex === index && (
                    <div className="px-6 pb-4">
                      <p className="text-gray-700 leading-relaxed">{faq.answer}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="mt-12 bg-blue-50 rounded-lg p-6 border border-blue-100">
              <h2 className="text-xl font-semibold text-gray-900 mb-3">Still have questions?</h2>
              <p className="text-gray-700 mb-4">
                Can&apos;t find the answer you&apos;re looking for? Our customer service team is here to help.
              </p>
              <a
                href="/contact"
                className="inline-block px-6 py-3 bg-gray-900 text-white rounded-full font-medium hover:bg-gray-800 transition-colors"
              >
                Contact Support
              </a>
            </div>
          </div>
        </div>
      </div>
  );
}

