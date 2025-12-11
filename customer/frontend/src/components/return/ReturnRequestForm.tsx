'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

interface OrderItem {
  productId: string;
  productName: string;
  price: number;
  quantity: number;
  selectedSize?: string;
  imageUrl?: string;
}

interface ReturnRequestFormProps {
  orderId: string;
  orderItems: OrderItem[];
  onSuccess: () => void;
  onCancel: () => void;
}

const RETURN_REASONS = [
  { value: 'defective', label: 'Defective/Damaged Item' },
  { value: 'wrong_item', label: 'Wrong Item Received' },
  { value: 'not_as_described', label: 'Not As Described' },
  { value: 'damaged', label: 'Damaged During Shipping' },
  { value: 'size_issue', label: 'Size Issue' },
  { value: 'other', label: 'Other' },
];

export const ReturnRequestForm: React.FC<ReturnRequestFormProps> = ({
  orderId,
  orderItems,
  onSuccess,
  onCancel,
}) => {
  const [selectedItems, setSelectedItems] = useState<{ [key: string]: { quantity: number; reason: string } }>({});
  const [returnReason, setReturnReason] = useState('');
  const [reasonDetails, setReasonDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleItem = (item: OrderItem) => {
    const key = `${item.productId}-${item.selectedSize || ''}`;
    if (selectedItems[key]) {
      const newSelected = { ...selectedItems };
      delete newSelected[key];
      setSelectedItems(newSelected);
    } else {
      setSelectedItems({
        ...selectedItems,
        [key]: { quantity: 1, reason: returnReason || 'other' },
      });
    }
  };

  const updateItemQuantity = (item: OrderItem, quantity: number) => {
    const key = `${item.productId}-${item.selectedSize || ''}`;
    if (selectedItems[key]) {
      setSelectedItems({
        ...selectedItems,
        [key]: { ...selectedItems[key], quantity: Math.max(1, Math.min(quantity, item.quantity)) },
      });
    }
  };

  const updateItemReason = (item: OrderItem, reason: string) => {
    const key = `${item.productId}-${item.selectedSize || ''}`;
    if (selectedItems[key]) {
      setSelectedItems({
        ...selectedItems,
        [key]: { ...selectedItems[key], reason },
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (Object.keys(selectedItems).length === 0) {
      setError('Please select at least one item to return');
      return;
    }

    if (!returnReason) {
      setError('Please select a return reason');
      return;
    }

    setSubmitting(true);

    try {
      const { apiClient } = await import('@/lib/api');
      
      const items = Object.entries(selectedItems).map(([key, data]) => {
        const parts = key.split('-');
        const productId = parts[0];
        const selectedSize = parts.slice(1).join('-'); // Handle sizes that might contain dashes
        return {
          productId,
          quantity: data.quantity,
          reason: data.reason,
          selectedSize: selectedSize && selectedSize.trim() ? selectedSize.trim() : undefined,
        };
      });

      await apiClient.createReturnRequest({
        orderId,
        items,
        reason: returnReason,
        reasonDetails: reasonDetails.trim() || undefined,
      });

      onSuccess();
    } catch (err: any) {
      setError(err.message || 'Failed to submit return request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedCount = Object.keys(selectedItems).length;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Select Items to Return</h3>
        <div className="space-y-3">
          {orderItems.map((item, index) => {
            const key = `${item.productId}-${item.selectedSize || ''}`;
            const isSelected = !!selectedItems[key];
            const selectedData = selectedItems[key];

            return (
              <div
                key={index}
                className={`border rounded-lg p-4 ${
                  isSelected ? 'border-blue-500 bg-blue-50' : 'border-gray-200'
                }`}
              >
                <div className="flex items-start gap-4">
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => toggleItem(item)}
                    className="mt-1 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <div className="flex-1">
                    <h4 className="font-medium text-gray-900">{item.productName}</h4>
                    {item.selectedSize && (
                      <p className="text-sm text-gray-500">Size: {item.selectedSize}</p>
                    )}
                    <p className="text-sm text-gray-500">
                      Ordered: {item.quantity} × ${item.price.toFixed(2)} = ${(item.price * item.quantity).toFixed(2)}
                    </p>
                  </div>
                </div>

                {isSelected && selectedData && (
                  <div className="mt-4 ml-8 space-y-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Return Quantity
                      </label>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => updateItemQuantity(item, selectedData.quantity - 1)}
                          className="px-3 py-1 border border-gray-300 rounded hover:bg-gray-50"
                          disabled={selectedData.quantity <= 1}
                        >
                          -
                        </button>
                        <span className="px-4 py-1 border border-gray-300 rounded bg-white min-w-[60px] text-center">
                          {selectedData.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateItemQuantity(item, selectedData.quantity + 1)}
                          className="px-3 py-1 border border-gray-300 rounded hover:bg-gray-50"
                          disabled={selectedData.quantity >= item.quantity}
                        >
                          +
                        </button>
                        <span className="text-sm text-gray-500 ml-2">
                          (max: {item.quantity})
                        </span>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Reason for Return
                      </label>
                      <select
                        value={selectedData.reason}
                        onChange={(e) => updateItemReason(item, e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        {RETURN_REASONS.map((reason) => (
                          <option key={reason.value} value={reason.value}>
                            {reason.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Overall Return Reason <span className="text-red-500">*</span>
        </label>
        <select
          value={returnReason}
          onChange={(e) => setReturnReason(e.target.value)}
          required
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">Select a reason</option>
          {RETURN_REASONS.map((reason) => (
            <option key={reason.value} value={reason.value}>
              {reason.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Additional Details (Optional)
        </label>
        <textarea
          value={reasonDetails}
          onChange={(e) => setReasonDetails(e.target.value)}
          rows={4}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="Please provide any additional information about your return..."
        />
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-800 text-sm">{error}</p>
        </div>
      )}

      <div className="flex gap-4 pt-4">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          className="flex-1 rounded-full"
          disabled={submitting}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          className="flex-1 gradient-button text-white rounded-full"
          disabled={submitting || selectedCount === 0}
        >
          {submitting ? 'Submitting...' : `Submit Return Request (${selectedCount} item${selectedCount !== 1 ? 's' : ''})`}
        </Button>
      </div>
    </form>
  );
};

