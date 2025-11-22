import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { createPaymentIntent, confirmStripePayment, payWithWallet, getWalletBalance } from '../../api/payments';
import './PaymentModal.css';

// Load Stripe publishable key from environment variable
const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || '');

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  eventId: string;
  eventName: string;
  amount: number;
  registrationData: {
    name: string;
    email: string;
    studentOrStaffId: string;
  };
  onPaymentSuccess: () => void;
}

function PaymentForm({ 
  eventId, 
  eventName, 
  amount, 
  registrationData, 
  onPaymentSuccess, 
  onClose 
}: Omit<PaymentModalProps, 'isOpen'>) {
  const stripe = useStripe();
  const elements = useElements();
  const [paymentMethod, setPaymentMethod] = useState<'stripe' | 'wallet'>('stripe');
  const [walletBalance, setWalletBalance] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const [message, setMessage] = useState<string>('');

  useEffect(() => {
    loadWalletBalance();
  }, []);

  const loadWalletBalance = async () => {
    try {
      const data = await getWalletBalance();
      setWalletBalance(data.balance);
    } catch (err) {
      console.error('Failed to load wallet balance:', err);
    }
  };

  const handleStripePayment = async () => {
    if (!stripe || !elements) {
      setError('Stripe has not loaded yet');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Create payment intent
      const { clientSecret } = await createPaymentIntent(eventId, amount);

      // Confirm card payment
      const cardElement = elements.getElement(CardElement);
      if (!cardElement) {
        throw new Error('Card element not found');
      }

      const { error: stripeError, paymentIntent } = await stripe.confirmCardPayment(clientSecret, {
        payment_method: {
          card: cardElement,
          billing_details: {
            name: registrationData.name,
            email: registrationData.email,
          },
        },
      });

      if (stripeError) {
        setError(stripeError.message || 'Payment failed');
        setLoading(false);
        return;
      }

      if (paymentIntent && paymentIntent.status === 'succeeded') {
        // Confirm payment on backend and complete registration
        await confirmStripePayment(paymentIntent.id, eventId, registrationData);
        setMessage('Payment successful! Registration complete.');
        setTimeout(() => {
          onPaymentSuccess();
          onClose();
        }, 2000);
      }
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Payment failed. Please try again.';
      setError(errorMessage);
      setLoading(false);
    }
  };

  const handleWalletPayment = async () => {
    if (walletBalance < amount) {
      setError(`Insufficient wallet balance. You need $${amount} but have $${walletBalance.toFixed(2)}`);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const result = await payWithWallet(eventId, registrationData);
      setMessage(`Payment successful! Registration complete. Remaining balance: $${result.remainingBalance?.toFixed(2)}`);
      setTimeout(() => {
        onPaymentSuccess();
        onClose();
      }, 2000);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Wallet payment failed. Please try again.';
      setError(errorMessage);
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (paymentMethod === 'stripe') {
      await handleStripePayment();
    } else {
      await handleWalletPayment();
    }
  };

  return (
    <div className="payment-form">
      <h2>Payment for {eventName}</h2>
      <div className="payment-amount">
        <strong>Amount: ${amount.toFixed(2)}</strong>
      </div>

      <div className="payment-method-selector">
        <label>
          <input
            type="radio"
            value="stripe"
            checked={paymentMethod === 'stripe'}
            onChange={(e) => setPaymentMethod(e.target.value as 'stripe')}
            disabled={loading}
          />
          Pay with Credit/Debit Card (Stripe)
        </label>
        <label>
          <input
            type="radio"
            value="wallet"
            checked={paymentMethod === 'wallet'}
            onChange={(e) => setPaymentMethod(e.target.value as 'wallet')}
            disabled={loading}
          />
          Pay with Wallet (Balance: ${walletBalance.toFixed(2)})
        </label>
      </div>

      <form onSubmit={handleSubmit}>
        {paymentMethod === 'stripe' && (
          <div className="card-element-container">
            <label>Card Details</label>
            <CardElement
              options={{
                hidePostalCode: true,
                style: {
                  base: {
                    fontSize: '16px',
                    color: '#424770',
                    '::placeholder': {
                      color: '#aab7c4',
                    },
                  },
                  invalid: {
                    color: '#9e2146',
                  },
                },
              }}
            />
          </div>
        )}

        {paymentMethod === 'wallet' && walletBalance < amount && (
          <div className="insufficient-funds-warning">
            ⚠️ Insufficient funds. Please add ${(amount - walletBalance).toFixed(2)} to your wallet or use a card.
          </div>
        )}

        {error && <div className="error-message">{error}</div>}
        {message && <div className="success-message">{message}</div>}

        <div className="button-group">
          <button type="button" onClick={onClose} disabled={loading} className="cancel-button">
            Cancel
          </button>
          <button 
            type="submit" 
            disabled={loading || (paymentMethod === 'wallet' && walletBalance < amount)}
            className="submit-button"
          >
            {loading ? 'Processing...' : `Pay $${amount.toFixed(2)}`}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function PaymentModal(props: PaymentModalProps) {
  if (!props.isOpen) return null;

  const modalContent = (
    <div className="modal-overlay" onClick={props.onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <Elements stripe={stripePromise}>
          <PaymentForm {...props} />
        </Elements>
      </div>
    </div>
  );

  // Render modal at root level using Portal
  return createPortal(modalContent, document.body);
}
