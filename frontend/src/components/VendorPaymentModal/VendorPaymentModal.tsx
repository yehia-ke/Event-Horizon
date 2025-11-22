import { useState } from 'react';
import { createPortal } from 'react-dom';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
import './VendorPaymentModal.css';

// Load Stripe publishable key from environment variable
const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || '');

interface VendorPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  applicationId: string;
  eventName: string;
  amount: number;
  eventType: 'bazaar' | 'booth';
  onPaymentSuccess: () => void;
}

function PaymentForm({ 
  applicationId,
  eventName, 
  amount, 
  eventType,
  onPaymentSuccess, 
  onClose 
}: Omit<VendorPaymentModalProps, 'isOpen'>) {
  const stripe = useStripe();
  const elements = useElements();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const [message, setMessage] = useState<string>('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements) {
      setError('Stripe has not loaded yet');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('Please log in first');
      }

      // Create payment intent
      const intentResponse = await fetch(`http://localhost:4000/api/vendors/applications/${applicationId}/create-payment-intent`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });

      if (!intentResponse.ok) {
        const errorData = await intentResponse.json();
        throw new Error(errorData.message || 'Failed to create payment');
      }

      const { clientSecret, paymentIntentId } = await intentResponse.json();

      // Confirm card payment
      const cardElement = elements.getElement(CardElement);
      if (!cardElement) {
        throw new Error('Card element not found');
      }

      const { error: stripeError, paymentIntent } = await stripe.confirmCardPayment(clientSecret, {
        payment_method: {
          card: cardElement,
        },
      });

      if (stripeError) {
        setError(stripeError.message || 'Payment failed');
        setLoading(false);
        return;
      }

      if (paymentIntent && paymentIntent.status === 'succeeded') {
        // Confirm payment on backend
        const confirmResponse = await fetch(`http://localhost:4000/api/vendors/applications/${applicationId}/confirm-payment`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            paymentIntentId,
            applicationId
          })
        });

        if (!confirmResponse.ok) {
          const errorData = await confirmResponse.json();
          throw new Error(errorData.message || 'Failed to confirm payment');
        }

        setMessage('Payment successful! Receipt and QR codes have been sent to your email.');
        setTimeout(() => {
          onPaymentSuccess();
          onClose();
        }, 2500);
      }
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Payment failed. Please try again.';
      setError(errorMessage);
      setLoading(false);
    }
  };

  return (
    <div className="vendor-payment-form">
      <h2>Payment for {eventType === 'bazaar' ? 'Bazaar' : 'Booth'} Participation</h2>
      <div className="event-details">
        <p className="event-name">{eventName}</p>
        <div className="payment-amount">
          <strong>Amount: ${amount.toFixed(2)}</strong>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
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

        {error && <div className="error-message">{error}</div>}
        {message && <div className="success-message">{message}</div>}

        <div className="button-group">
          <button type="button" onClick={onClose} disabled={loading} className="cancel-button">
            Cancel
          </button>
          <button 
            type="submit" 
            disabled={loading || !stripe}
            className="submit-button"
          >
            {loading ? 'Processing...' : `Pay $${amount.toFixed(2)}`}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function VendorPaymentModal(props: VendorPaymentModalProps) {
  if (!props.isOpen) return null;

  const modalContent = (
    <div className="vendor-modal-overlay" onClick={props.onClose}>
      <div className="vendor-modal-content" onClick={(e) => e.stopPropagation()}>
        <Elements stripe={stripePromise}>
          <PaymentForm {...props} />
        </Elements>
      </div>
    </div>
  );

  // Render modal at root level using Portal
  return createPortal(modalContent, document.body);
}
