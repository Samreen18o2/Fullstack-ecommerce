'use client';

const STORAGE_KEY = 'customerMessages:lastViewedAt';
export const CUSTOMER_MESSAGES_VIEWED_EVENT = 'customer-messages-viewed';

export const getCustomerMessagesLastViewed = (): number => {
  if (typeof window === 'undefined') return 0;
  const storedValue = window.localStorage.getItem(STORAGE_KEY);
  const parsed = storedValue ? Number(storedValue) : 0;
  return Number.isFinite(parsed) ? parsed : 0;
};

export const markCustomerMessagesViewed = (timestamp?: number) => {
  if (typeof window === 'undefined') return;
  const value = String(timestamp ?? Date.now());
  window.localStorage.setItem(STORAGE_KEY, value);
  window.dispatchEvent(new Event(CUSTOMER_MESSAGES_VIEWED_EVENT));
};

export const CUSTOMER_MESSAGES_STORAGE_KEY = STORAGE_KEY;

