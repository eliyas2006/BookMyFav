import crypto from 'node:crypto';

export const BOOKING_FEE_RATE = 0.06;
export const MAX_TICKETS_PER_ORDER = 6;

export function calculateBookingPricing(unitPrice, quantity) {
  const safePrice = Number(unitPrice);
  const safeQuantity = Number(quantity);

  if (Number.isNaN(safePrice) || safePrice < 0) {
    throw new Error('Unit price must be a non-negative number.');
  }
  if (!Number.isInteger(safeQuantity) || safeQuantity < 1) {
    throw new Error('Quantity must be a positive integer.');
  }

  const subtotal = safePrice * safeQuantity;
  const bookingFee = Math.round(subtotal * BOOKING_FEE_RATE);
  const totalAmount = subtotal + bookingFee;

  return {
    unitPrice: safePrice,
    quantity: safeQuantity,
    subtotal,
    bookingFee,
    totalAmount,
  };
}

export function generateBookingReference() {
  return `BMF-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}
