'use client';

import React from 'react';
import { Mail, MessageCircle, Phone, Clock, HelpCircle, FileText, ShoppingBag, CreditCard } from 'lucide-react';
import Link from 'next/link';

export default function HelpPage() {
  return (
    <div className="min-h-screen bg-gray-50 py-16">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-12">
            <h1 className="text-4xl font-serif font-semibold text-gray-900 mb-4">How Can We Help You?</h1>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              We&apos;re here to assist you with any questions or concerns. Choose the best way to reach us or explore our help resources.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
            {/* Contact Options */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-shadow">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-4">
                <Mail className="h-6 w-6 text-blue-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Email Support</h3>
              <p className="text-gray-600 mb-4 text-sm">
                Send us an email and we&apos;ll get back to you within 24 hours.
              </p>
              <a
                href="/contact"
                className="text-blue-600 hover:text-blue-700 font-medium text-sm"
              >
                Send Email →
              </a>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-shadow">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mb-4">
                <MessageCircle className="h-6 w-6 text-green-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Live Chat</h3>
              <p className="text-gray-600 mb-4 text-sm">
                Chat with our support team in real-time for immediate assistance.
              </p>
              <a
                href="/contact"
                className="text-green-600 hover:text-green-700 font-medium text-sm"
              >
                Start Chat →
              </a>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-shadow">
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mb-4">
                <Phone className="h-6 w-6 text-purple-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Phone Support</h3>
              <p className="text-gray-600 mb-4 text-sm">
                Call us Monday-Friday, 9 AM - 6 PM EST for immediate help.
              </p>
              <p className="text-purple-600 font-medium text-sm">
                1-800-SHOPMART
              </p>
            </div>
          </div>

          {/* Help Topics */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 md:p-12 mb-12">
            <h2 className="text-2xl font-semibold text-gray-900 mb-8">Popular Help Topics</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Link
                href="/shipping"
                className="flex items-start gap-4 p-4 rounded-lg border border-gray-200 hover:border-gray-300 hover:bg-gray-50 transition-colors"
              >
                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                  <ShoppingBag className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 mb-1">Shipping Information</h3>
                  <p className="text-sm text-gray-600">Learn about shipping options, delivery times, and tracking your order.</p>
                </div>
              </Link>

              <Link
                href="/returns"
                className="flex items-start gap-4 p-4 rounded-lg border border-gray-200 hover:border-gray-300 hover:bg-gray-50 transition-colors"
              >
                <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center flex-shrink-0">
                  <FileText className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 mb-1">Returns & Exchanges</h3>
                  <p className="text-sm text-gray-600">Understand our return policy and how to process a return or exchange.</p>
                </div>
              </Link>

              <Link
                href="/faq"
                className="flex items-start gap-4 p-4 rounded-lg border border-gray-200 hover:border-gray-300 hover:bg-gray-50 transition-colors"
              >
                <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center flex-shrink-0">
                  <HelpCircle className="h-5 w-5 text-purple-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 mb-1">Frequently Asked Questions</h3>
                  <p className="text-sm text-gray-600">Browse common questions and find quick answers to your queries.</p>
                </div>
              </Link>

              <div className="flex items-start gap-4 p-4 rounded-lg border border-gray-200">
                <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center flex-shrink-0">
                  <CreditCard className="h-5 w-5 text-amber-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 mb-1">Payment & Billing</h3>
                  <p className="text-sm text-gray-600">Information about payment methods, billing, and order charges.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Support Hours */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 md:p-12">
            <div className="flex items-start gap-4 mb-6">
              <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center flex-shrink-0">
                <Clock className="h-6 w-6 text-gray-600" />
              </div>
              <div>
                <h2 className="text-2xl font-semibold text-gray-900 mb-4">Support Hours</h2>
                <div className="space-y-2 text-gray-700">
                  <p><strong>Monday - Friday:</strong> 9:00 AM - 6:00 PM EST</p>
                  <p><strong>Saturday:</strong> 10:00 AM - 4:00 PM EST</p>
                  <p><strong>Sunday:</strong> Closed</p>
                </div>
                <p className="text-gray-600 text-sm mt-4">
                  Email support is available 24/7, and we typically respond within 24 hours.
                </p>
              </div>
            </div>

            <div className="border-t border-gray-200 pt-6 mt-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Still Need Help?</h3>
              <p className="text-gray-700 mb-6">
                If you can&apos;t find what you&apos;re looking for, our customer service team is ready to assist you.
              </p>
              <Link
                href="/contact"
                className="inline-block px-6 py-3 bg-gray-900 text-white rounded-full font-medium hover:bg-gray-800 transition-colors"
              >
                Contact Support
              </Link>
            </div>
          </div>
        </div>
      </div>
  );
}

