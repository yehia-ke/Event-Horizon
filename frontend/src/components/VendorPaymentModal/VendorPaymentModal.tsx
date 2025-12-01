import { useState, useEffect } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Button from '@mui/material/Button';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import CircularProgress from '@mui/material/CircularProgress';
import Stack from '@mui/material/Stack';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormControl from '@mui/material/FormControl';
import { getWalletBalance } from '../../api/payments';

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
  const [paymentMethod, setPaymentMethod] = useState<'stripe' | 'wallet'>('stripe');
  const [walletBalance, setWalletBalance] = useState<number>(0);
  const [loadingWallet, setLoadingWallet] = useState(false);

  useEffect(() => {
    const fetchWalletBalance = async () => {
      setLoadingWallet(true);
      try {
        const token = localStorage.getItem('token');
        if (token) {
          const data = await getWalletBalance();
          setWalletBalance(data.balance);
        }
      } catch (err) {
        console.error('Failed to fetch wallet balance:', err);
      } finally {
        setLoadingWallet(false);
      }
    };

    fetchWalletBalance();
  }, []);

  const handleStripePayment = async () => {
    if (!stripe || !elements) {
      setError('Stripe has not loaded yet');
      return;
    }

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
      throw new Error(errorMessage);
    }
  };

  const handleWalletPayment = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('Please log in first');
      }

      const response = await fetch(`http://localhost:4000/api/vendors/applications/${applicationId}/pay-with-wallet`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          amount,
          applicationId
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Wallet payment failed');
      }

      setMessage('Payment successful! Receipt and QR codes have been sent to your email.');
      setTimeout(() => {
        onPaymentSuccess();
        onClose();
      }, 2500);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Wallet payment failed. Please try again.';
      throw new Error(errorMessage);
    }
  };

  const handleSubmit = async () => {
    setLoading(true);
    setError('');
    setMessage('');

    try {
      if (paymentMethod === 'stripe') {
        await handleStripePayment();
      } else {
        await handleWalletPayment();
      }
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Payment failed. Please try again.';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <DialogTitle sx={{ bgcolor: '#05070a', pb: 1 }}>{eventName}</DialogTitle>
      <DialogContent dividers sx={{ bgcolor: '#05070a', pt: 3, pb: 2 }}>
        <Stack spacing={3}>
          <Box sx={{ textAlign: 'center' }}>
            <Typography variant="h3" gutterBottom sx={{ fontWeight: 600 }}>
              ${amount.toFixed(2)}
            </Typography>
            <Typography variant="body1" color="text.secondary">
              {eventType === 'bazaar' ? 'Bazaar' : 'Booth'} Participation Fee
            </Typography>
          </Box>

          <FormControl component="fieldset">
            <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 600, mb: 1.5 }}>
              Payment Method
            </Typography>
            <RadioGroup
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as 'stripe' | 'wallet')}
            >
              <FormControlLabel
                value="stripe"
                control={<Radio />}
                label="Credit/Debit Card"
                sx={{ mb: 1 }}
              />
              <FormControlLabel
                value="wallet"
                control={<Radio />}
                label={
                  loadingWallet
                    ? 'Loading wallet balance...'
                    : `Wallet (Balance: $${walletBalance.toFixed(2)})`
                }
                disabled={loadingWallet}
              />
            </RadioGroup>
          </FormControl>

          {paymentMethod === 'stripe' && (
            <Box>
              <Typography variant="subtitle2" gutterBottom sx={{ mb: 1.5, fontWeight: 600 }}>
                Card Details
              </Typography>
              <Box
                sx={{
                  p: 2,
                  border: 1,
                  borderColor: 'divider',
                  borderRadius: 1,
                }}
              >
                <CardElement
                  options={{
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
              </Box>
            </Box>
          )}

          {paymentMethod === 'wallet' && walletBalance < amount && (
            <Alert severity="warning">
              Insufficient funds. Please add ${(amount - walletBalance).toFixed(2)} to your wallet or use a card.
            </Alert>
          )}

          {error && <Alert severity="error">{error}</Alert>}
          {message && <Alert severity="success">{message}</Alert>}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ p: 2.5, bgcolor: '#05070a' }}>
        <Button onClick={onClose} disabled={loading} color="inherit">
          Cancel
        </Button>
        <Button
          variant="contained"
          onClick={handleSubmit}
          disabled={loading || (paymentMethod === 'wallet' && walletBalance < amount)}
          startIcon={loading ? <CircularProgress size={20} color="inherit" /> : null}
          sx={{
            '&.Mui-disabled': {
              bgcolor: 'primary.main',
              color: 'white',
              opacity: 0.7,
            },
          }}
        >
          {loading ? 'Processing...' : `Pay $${amount.toFixed(2)}`}
        </Button>
      </DialogActions>
    </>
  );
}

export default function VendorPaymentModal(props: VendorPaymentModalProps) {
  return (
    <Dialog 
      open={props.isOpen} 
      onClose={props.onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          bgcolor: '#05070a',
        }
      }}
    >
      <Elements stripe={stripePromise}>
        <PaymentForm {...props} />
      </Elements>
    </Dialog>
  );
}
