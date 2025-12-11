'use client';

import React from 'react';
import { Truck, Package, Clock, Shield } from 'lucide-react';

export default function ShippingPage() {
  return (
    <div className="min-h-screen bg-gray-50 py-16">
        <div className="max-w-4xl mx-auto px-6">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 md:p-12">
            <h1 className="text-4xl font-serif font-semibold text-gray-900 mb-4">Shipping Information</h1>
            <p className="text-lg text-gray-600 mb-12">
              Everything you need to know about our shipping policies and delivery options.
            </p>

            <div className="space-y-12">
              {/* Shipping Options */}
              <section>
                <div className="flex items-center gap-3 mb-6">
                  <Truck className="h-6 w-6 text-gray-900" />
                  <h2 className="text-2xl font-semibold text-gray-900">Shipping Options</h2>
                </div>
                <div className="space-y-6">
                  <div className="border-l-4 border-blue-500 pl-6 py-4 bg-blue-50 rounded-r-lg">
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Standard Shipping</h3>
                    <p className="text-gray-700 mb-2">
                      <strong>Delivery Time:</strong> 5-7 business days
                    </p>
                    <p className="text-gray-700 mb-2">
                      <strong>Cost:</strong> Free on orders over $50, otherwise $5.99
                    </p>
                    <p className="text-gray-600">
                      Standard shipping is available to all locations within the United States. Orders are processed within 1-2 business days.
                    </p>
                  </div>

                  <div className="border-l-4 border-green-500 pl-6 py-4 bg-green-50 rounded-r-lg">
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Express Shipping</h3>
                    <p className="text-gray-700 mb-2">
                      <strong>Delivery Time:</strong> 2-3 business days
                    </p>
                    <p className="text-gray-700 mb-2">
                      <strong>Cost:</strong> $12.99
                    </p>
                    <p className="text-gray-600">
                      Get your order faster with express shipping. Available for most items and locations.
                    </p>
                  </div>

                  <div className="border-l-4 border-purple-500 pl-6 py-4 bg-purple-50 rounded-r-lg">
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Overnight Shipping</h3>
                    <p className="text-gray-700 mb-2">
                      <strong>Delivery Time:</strong> Next business day
                    </p>
                    <p className="text-gray-700 mb-2">
                      <strong>Cost:</strong> $24.99
                    </p>
                    <p className="text-gray-600">
                      Need it urgently? Overnight shipping ensures your order arrives the next business day. Orders must be placed before 2 PM EST.
                    </p>
                  </div>
                </div>
              </section>

              {/* Processing Time */}
              <section>
                <div className="flex items-center gap-3 mb-6">
                  <Clock className="h-6 w-6 text-gray-900" />
                  <h2 className="text-2xl font-semibold text-gray-900">Processing Time</h2>
                </div>
                <div className="bg-gray-50 rounded-lg p-6">
                  <p className="text-gray-700 mb-4">
                    All orders are processed within <strong>1-2 business days</strong> (Monday through Friday, excluding holidays) after we receive your order confirmation email.
                  </p>
                  <p className="text-gray-700">
                    You will receive a shipping confirmation email with a tracking number once your order has been shipped. You can use this tracking number to monitor your package&apos;s progress.
                  </p>
                </div>
              </section>

              {/* International Shipping */}
              <section>
                <div className="flex items-center gap-3 mb-6">
                  <Package className="h-6 w-6 text-gray-900" />
                  <h2 className="text-2xl font-semibold text-gray-900">International Shipping</h2>
                </div>
                <div className="bg-gray-50 rounded-lg p-6">
                  <p className="text-gray-700 mb-4">
                    We currently ship to the United States only. International shipping options may be available in the future.
                  </p>
                  <p className="text-gray-700">
                    For international shipping inquiries, please contact our customer service team.
                  </p>
                </div>
              </section>

              {/* Shipping Protection */}
              <section>
                <div className="flex items-center gap-3 mb-6">
                  <Shield className="h-6 w-6 text-gray-900" />
                  <h2 className="text-2xl font-semibold text-gray-900">Shipping Protection</h2>
                </div>
                <div className="bg-gray-50 rounded-lg p-6">
                  <p className="text-gray-700 mb-4">
                    All orders are fully insured during transit. If your package is lost or damaged during shipping, we will replace it at no cost to you.
                  </p>
                  <p className="text-gray-700">
                    Please inspect your package upon delivery. If you notice any damage, please contact us within 48 hours of delivery.
                  </p>
                </div>
              </section>

              {/* Tracking Your Order */}
              <section>
                <h2 className="text-2xl font-semibold text-gray-900 mb-6">Tracking Your Order</h2>
                <div className="bg-gray-50 rounded-lg p-6">
                  <p className="text-gray-700 mb-4">
                    Once your order ships, you&apos;ll receive an email with a tracking number. You can use this number to:
                  </p>
                  <ul className="list-disc list-inside space-y-2 text-gray-700 ml-4">
                    <li>Track your package in real-time</li>
                    <li>Receive delivery notifications</li>
                    <li>View estimated delivery dates</li>
                    <li>Update delivery preferences (where available)</li>
                  </ul>
                </div>
              </section>

              {/* Contact */}
              <section className="bg-blue-50 rounded-lg p-6 border border-blue-100">
                <h2 className="text-xl font-semibold text-gray-900 mb-3">Questions About Shipping?</h2>
                <p className="text-gray-700 mb-4">
                  If you have any questions about shipping, delivery times, or tracking your order, please don&apos;t hesitate to contact us.
                </p>
                <a
                  href="/contact"
                  className="inline-block px-6 py-3 bg-gray-900 text-white rounded-full font-medium hover:bg-gray-800 transition-colors"
                >
                  Contact Support
                </a>
              </section>
            </div>
          </div>
        </div>
      </div>
  );
}

