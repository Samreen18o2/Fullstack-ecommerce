'use client';

import { Product } from '@/types/product';

export const getProductSizeOptions = (product: Product): string[] => {
  const { size } = product;
  if (!size) return [];

  let raw = size.trim();
  if (!raw) return [];

  // Attempt to parse JSON style arrays e.g. '["S","M","L"]'
  if ((raw.startsWith('[') && raw.endsWith(']')) || (raw.startsWith('{') && raw.endsWith('}'))) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.map((item) => String(item).trim()).filter(Boolean);
      }
    } catch {
      // fall back to delimiter parsing
    }
  }

  const delimiters = /[,/|;]/;
  if (delimiters.test(raw)) {
    return raw
      .split(delimiters)
      .map((item) => item.trim())
      .filter(Boolean);
  }

  return [raw];
};

