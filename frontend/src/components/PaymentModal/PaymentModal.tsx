import { useState, useEffect } from 'react'
import { loadStripe } from '@stripe/stripe-js'
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import Button from '@mui/material/Button'
import Radio from '@mui/material/Radio'
import RadioGroup from '@mui/material/RadioGroup'
import FormControlLabel from '@mui/material/FormControlLabel'
import Alert from '@mui/material/Alert'
import Typography from '@mui/material/Typography'
import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import CircularProgress from '@mui/material/CircularProgress'
import Divider from '@mui/material/Divider'
import { createPaymentIntent, confirmStripePayment, payWithWallet, getWalletBalance } from '../../api/payments'

// Load Stripe publishable key from environment variable
const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || '')

interface PaymentModalProps {
  isOpen: boolean
  onClose: () => void
  eventId: string
  eventName: string
  amount: number
  registrationData: {
    name: string
    email: string
    studentOrStaffId: string
  }
  onPaymentSuccess: () => void
}

function PaymentForm({
  eventId,
  eventName,
  amount,
  registrationData,
  onPaymentSuccess,
  onClose,
}: Omit<PaymentModalProps, 'isOpen'>) {
  const stripe = useStripe()
  const elements = useElements()
  const [paymentMethod, setPaymentMethod] = useState<'stripe' | 'wallet'>('stripe')
  const [walletBalance, setWalletBalance] = useState<number>(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string>('')
  const [message, setMessage] = useState<string>('')

  useEffect(() => {
    loadWalletBalance()
  }, [])

  const loadWalletBalance = async () => {
    try {
      const data = await getWalletBalance()
      setWalletBalance(data.balance)
    } catch (err) {
      console.error('Failed to load wallet balance:', err)
    }
  }

  const handleStripePayment = async () => {
    if (!stripe || !elements) {
      setError('Stripe has not loaded yet')
      return
    }

    setLoading(true)
    setError('')

    try {
      // Create payment intent
      const { clientSecret } = await createPaymentIntent(eventId, amount)

      // Confirm card payment
      const cardElement = elements.getElement(CardElement)
      if (!cardElement) {
        throw new Error('Card element not found')
      }

      const { error: stripeError, paymentIntent } = await stripe.confirmCardPayment(clientSecret, {
        payment_method: {
          card: cardElement,
          billing_details: {
            name: registrationData.name,
            email: registrationData.email,
          },
        },
      })

      if (stripeError) {
        setError(stripeError.message || 'Payment failed')
        setLoading(false)
        return
      }

      if (paymentIntent && paymentIntent.status === 'succeeded') {
        // Confirm payment on backend and complete registration
        await confirmStripePayment(paymentIntent.id, eventId, registrationData)
        setMessage('Payment successful! Registration complete.')
        setLoading(false)
        // Delay before calling onPaymentSuccess to show the message
        setTimeout(() => {
          onPaymentSuccess()
        }, 2000)
      }
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Payment failed. Please try again.'
      setError(errorMessage)
      setLoading(false)
    }
  }

  const handleWalletPayment = async () => {
    if (walletBalance < amount) {
      setError(`Insufficient wallet balance. You need $${amount} but have $${walletBalance.toFixed(2)}`)
      return
    }

    setLoading(true)
    setError('')

    try {
      const result = await payWithWallet(eventId, registrationData)
      setMessage(`Payment successful! Registration complete. Remaining balance: $${result.remainingBalance?.toFixed(2)}`)
      setLoading(false)
      // Delay before calling onPaymentSuccess to show the message
      setTimeout(() => {
        onPaymentSuccess()
      }, 2000)
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Wallet payment failed. Please try again.'
      setError(errorMessage)
      setLoading(false)
    }
  }

  const handleSubmit = async () => {
    if (paymentMethod === 'stripe') {
      await handleStripePayment()
    } else {
      await handleWalletPayment()
    }
  }

  return (
    <>
      <DialogTitle>
        <Typography variant="h6" component="div" sx={{ fontWeight: 600 }}>
          Payment for {eventName}
        </Typography>
      </DialogTitle>
      <DialogContent dividers>
        <Stack spacing={3} sx={{ mt: 1 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="subtitle1">Total Amount:</Typography>
            <Typography variant="h5" color="primary.main" sx={{ fontWeight: 700 }}>
              ${amount.toFixed(2)}
            </Typography>
          </Box>

          <Divider />

          <Box>
            <Typography variant="subtitle2" gutterBottom>
              Select Payment Method
            </Typography>
            <RadioGroup
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as 'stripe' | 'wallet')}
            >
              <FormControlLabel
                value="stripe"
                control={<Radio />}
                label="Pay with Credit/Debit Card (Stripe)"
                disabled={loading}
              />
              <FormControlLabel
                value="wallet"
                control={<Radio />}
                label={`Pay with Wallet (Balance: $${walletBalance.toFixed(2)})`}
                disabled={loading}
              />
            </RadioGroup>
          </Box>

          {paymentMethod === 'stripe' && (
            <Box sx={{ p: 2, border: 1, borderColor: 'divider', borderRadius: 1 }}>
              <Typography variant="caption" color="text.secondary" gutterBottom display="block">
                Card Details
              </Typography>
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
      <DialogActions sx={{ p: 2.5 }}>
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
  )
}

export default function PaymentModal(props: PaymentModalProps) {
  return (
    <Dialog open={props.isOpen} onClose={props.onClose} maxWidth="sm" fullWidth>
      <Elements stripe={stripePromise}>
        <PaymentForm {...props} />
      </Elements>
    </Dialog>
  )
}
