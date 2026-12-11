import { BOOKING_FEE_RATE, MAX_TICKETS_PER_ORDER } from '../data/mockSportsData';

const DRAFT_STORAGE_KEY = 'bookmyfav_booking_draft_v1';

export function calculatePricing(unitPrice, quantity) {
  const safeQty = Math.max(0, Number(quantity) || 0);
  const subtotal = unitPrice * safeQty;
  const bookingFee = Math.round(subtotal * BOOKING_FEE_RATE);
  const totalAmount = subtotal + bookingFee;
  return { unitPrice, quantity: safeQty, subtotal, bookingFee, totalAmount };
}

export function validateTicketSelection(quantity, availableQty) {
  const num = Number(quantity);
  if (availableQty <= 0) {
    return 'This ticket category is currently sold out.';
  }
  if (!Number.isInteger(num) || num < 1) {
    return 'Please select at least 1 ticket.';
  }
  if (num > availableQty) {
    return `Only ${availableQty} ticket${availableQty === 1 ? '' : 's'} remaining in this category.`;
  }
  if (num > MAX_TICKETS_PER_ORDER) {
    return `Maximum ${MAX_TICKETS_PER_ORDER} tickets allowed per booking.`;
  }
  return '';
}

export function saveBookingDraft(draft) {
  try {
    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

export function loadBookingDraft() {
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearBookingDraft() {
  try {
    localStorage.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}
