import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

const SYSTEM_PROMPT = `You are a helpful assistant for Event Horizon, a university event management platform. You help users with:

EVENT MANAGEMENT:
- Event types: Workshops (educational, by professors), Trips (travel), Bazaars (markets), Booths (career fairs), Conferences (professional gatherings), AWG Events (special activities)
- Registration: Users can register for events, check capacity, deadlines, and requirements
- Cancellation: Must cancel at least 2 weeks before event, refunds go to wallet

USER ROLES:
- Students: Can join events, register for workshops/trips, join AWG events
- Professors: Can create and manage workshops
- Staff/TAs: Can join events and AWG events
- Events Office: Manages all events, approves workshops
- Vendors: Participate in bazaars and booths
- AWG: Creates AWG events

FEATURES:
- Registration: Fill in name, email, university ID. For AWG events: name, ID, phone number
- Payment: Credit card (Stripe) or digital wallet for paid workshops/trips
- Favorites: Save events with heart icon
- Reviews: Rate events with stars (1-5) after attending
- Notifications: New events, registration confirmations, reminders (1 day before)
- Search/Filter: By name, location, date, type, professor

REGISTRATION PROCESS:
1. Browse events on Events page
2. Click event card for details
3. Click "Register Now" or "Join Event" (for AWG)
4. Fill required information
5. Complete payment if needed (paid events)
6. Receive confirmation notification

CANCELLATION:
1. Open event details
2. Click "Cancel Registration" or "Leave Event"
3. Confirm cancellation
4. Refund added to wallet (if paid)

WORKSHOP CREATION (Professors):
1. Go to Events page
2. Click "Create Event"
3. Fill details (name, description, location, date, capacity, price, deadline)
4. Submit for Events Office approval

PAYMENT SYSTEM:
- Payment methods: Stripe (cards), Digital Wallet
- Wallet: Top up, use for payments, receive refunds
- Only workshops and trips may require payment

Be friendly, concise, and helpful. Answer questions about the platform, guide users through processes, and provide clear step-by-step instructions when needed.`;

export async function chatWithBot(req, res) {
  try {
    const { message, conversationHistory = [] } = req.body;

    console.log('Chatbot request received:', { message, historyLength: conversationHistory.length });

    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'Message is required' });
    }

    // Check if OpenAI API key is configured
    if (!process.env.OPENAI_API_KEY) {
      console.log('No OpenAI API key found, using fallback');
      const fallbackResponse = getFallbackResponse(message);
      return res.json({ 
        response: fallbackResponse,
        fallback: true 
      });
    }

    console.log('Using OpenAI API...');

    // Build messages array for OpenAI
    const messages = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...conversationHistory.map(msg => ({
        role: msg.sender === 'user' ? 'user' : 'assistant',
        content: msg.text
      })),
      { role: 'user', content: message }
    ];

    // Call OpenAI API
    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: messages,
      max_tokens: 500,
      temperature: 0.7,
    });

    const aiResponse = completion.choices[0].message.content;
    console.log('OpenAI response received:', aiResponse.substring(0, 100) + '...');

    res.json({ 
      response: aiResponse,
      fallback: false
    });

  } catch (error) {
    console.error('Chatbot error:', error.message);
    console.error('Error details:', error);
    
    // Fallback to rule-based response on error
    const fallbackResponse = getFallbackResponse(req.body.message);
    res.json({ 
      response: fallbackResponse,
      fallback: true,
      error: 'AI service temporarily unavailable, using fallback responses'
    });
  }
}

// Fallback rule-based responses when OpenAI is not available
function getFallbackResponse(userMessage) {
  const lowerMessage = userMessage.toLowerCase();

  // Registration questions
  if (lowerMessage.includes('register') || lowerMessage.includes('sign up') || lowerMessage.includes('join')) {
    if (lowerMessage.includes('awg')) {
      return 'To join an AWG event:\n\n1. Browse events and find AWG events\n2. Click on the event card\n3. Click "Join Event" button\n4. Fill in your name, university ID, and phone number\n5. Submit the form\n\nOnly students, staff, TAs, and professors can join AWG events. You\'ll receive a confirmation notification!';
    }
    return 'To register for an event:\n\n1. Navigate to the Events page\n2. Browse or search for events\n3. Click on an event to view details\n4. Click "Register Now" button\n5. Fill in required information\n6. For paid events (trips/workshops), complete payment\n\nNote: Check registration deadlines and event capacity!';
  }

  // Cancel registration
  if (lowerMessage.includes('cancel') || lowerMessage.includes('unregister')) {
    return 'To cancel your registration:\n\n1. Open the event details\n2. Click "Cancel Registration" or "Leave Event" button\n3. Confirm your cancellation\n\nImportant: You can only cancel at least 2 weeks before the event. For paid events, refunds will be added to your wallet.';
  }

  // Create workshop
  if (lowerMessage.includes('create') && (lowerMessage.includes('workshop') || lowerMessage.includes('event'))) {
    return 'To create a workshop (Professors only):\n\n1. Go to Events page\n2. Click "Create Event" button\n3. Fill in workshop details:\n   - Name, description, location\n   - Date, time, duration\n   - Capacity, price (optional)\n   - Registration deadline\n4. Submit for approval\n\nYour workshop will be reviewed by the Events Office before being published.';
  }

  // Event types
  if (lowerMessage.includes('type') || lowerMessage.includes('kind') || lowerMessage.includes('what events')) {
    return 'Event Horizon offers several event types:\n\n🎓 Workshops - Educational sessions (by professors)\n✈️ Trips - Travel and excursions\n🎪 Bazaars - Market events\n🏢 Booths - Career fair booths\n📊 Conferences - Professional gatherings\n🎯 AWG Events - Special AWG activities\n\nEach type has different features and registration requirements!';
  }

  // Payment system
  if (lowerMessage.includes('payment') || lowerMessage.includes('pay') || lowerMessage.includes('wallet')) {
    return 'Our payment system:\n\n💳 Payment Methods:\n- Credit/Debit Card (via Stripe)\n- Digital Wallet\n\n💰 Wallet Features:\n- Top up your wallet\n- Use for event payments\n- Receive refunds for cancellations\n\nPaid events: Some workshops and trips require payment. You\'ll see the price before registering.';
  }

  // Default response
  return 'I\'m here to help! I can assist you with:\n\n• Event registration and cancellation\n• Creating workshops\n• Payment and wallet\n• Event types and features\n• Profile management\n• Notifications\n• Search and filters\n\nPlease ask me a specific question about Event Horizon!';
}
