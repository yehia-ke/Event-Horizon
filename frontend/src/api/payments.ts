import { api } from './client';

export interface PaymentIntent {
  clientSecret: string;
  paymentId: string;
  amount: number;
}

export interface Payment {
  _id: string;
  user: string;
  event: {
    _id: string;
    eventName: string;
    eventType: string;
    startTime: string;
  };
  amount: number;
  paymentMethod: 'stripe' | 'wallet';
  paymentStatus: 'pending' | 'completed' | 'failed' | 'refunded';
  currency: string;
  createdAt: string;
}

export interface WalletBalance {
  balance: number;
  currency: string;
}

export interface PaymentConfirmation {
  success: boolean;
  message: string;
  registration: unknown;
  payment: {
    id: string;
    amount: number;
    status: string;
  };
  remainingBalance?: number;
}

// Create Stripe payment intent
export async function createPaymentIntent(eventId: string, amount: number): Promise<PaymentIntent> {
  return api<PaymentIntent>('/api/payments/create-payment-intent', {
    method: 'POST',
    body: { eventId, amount }
  });
}

// Confirm Stripe payment
export async function confirmStripePayment(
  paymentIntentId: string,
  eventId: string,
  registrationData: {
    name: string;
    email: string;
    studentOrStaffId: string;
  }
): Promise<PaymentConfirmation> {
  return api<PaymentConfirmation>('/api/payments/confirm-stripe-payment', {
    method: 'POST',
    body: { paymentIntentId, eventId, registrationData }
  });
}

// Pay with wallet
export async function payWithWallet(
  eventId: string,
  registrationData: {
    name: string;
    email: string;
    studentOrStaffId: string;
  }
): Promise<PaymentConfirmation> {
  return api<PaymentConfirmation>('/api/payments/pay-with-wallet', {
    method: 'POST',
    body: { eventId, registrationData }
  });
}

// Get wallet balance
export async function getWalletBalance(): Promise<WalletBalance> {
  return api<WalletBalance>('/api/payments/wallet-balance', {
    method: 'GET'
  });
}

// Get payment history
export async function getMyPayments(): Promise<Payment[]> {
  return api<Payment[]>('/api/payments/my-payments', {
    method: 'GET'
  });
}

// Add funds to wallet (for testing)
export async function addWalletFunds(amount: number): Promise<{ success: boolean; newBalance: number }> {
  return api<{ success: boolean; newBalance: number }>('/api/payments/add-wallet-funds', {
    method: 'POST',
    body: { amount }
  });
}

