# AI Chatbot Implementation

## Overview
The Event Horizon platform now includes an intelligent AI chatbot that helps users with questions about events, registration, payments, and platform features.

## Features

### 🤖 AI-Powered Responses
- Uses OpenAI's GPT-3.5-turbo for natural language understanding
- Understands context and conversation history
- Provides detailed, helpful answers to user questions
- Falls back to rule-based responses if OpenAI is unavailable

### 💬 User Interface
- Floating chat button in bottom-right corner
- Beautiful Material-UI dialog interface
- Gradient purple theme matching the app
- Real-time typing indicators
- Message timestamps
- Quick help topics (suggested questions)
- Smooth animations and transitions
- Dark mode support

### 🎯 Knowledge Base
The chatbot can help with:
- Event registration and cancellation
- Creating and managing workshops
- AWG event participation
- Payment system and wallet
- Event types and features
- User roles and permissions
- Profile management
- Notifications system
- Search and filtering
- Reviews and ratings
- General platform help

## Setup

### 1. Install Dependencies
```bash
cd backend
npm install openai
```

### 2. Configure OpenAI API Key (Optional)
Add your OpenAI API key to `backend/.env`:
```env
OPENAI_API_KEY=sk-your-api-key-here
```

**Get your API key:**
1. Go to https://platform.openai.com/api-keys
2. Sign up or log in
3. Create a new API key
4. Copy and paste it in your .env file

**Note:** The chatbot will work without an API key using intelligent fallback responses, but won't have full natural language understanding.

### 3. Restart Backend Server
```bash
cd backend
npm run dev
```

## API Endpoint

### POST `/api/chatbot/chat`
Send a message to the chatbot and get a response.

**Request Body:**
```json
{
  "message": "How do I register for an event?",
  "conversationHistory": [
    {
      "text": "Hello!",
      "sender": "user"
    },
    {
      "text": "Hi! How can I help?",
      "sender": "bot"
    }
  ]
}
```

**Response:**
```json
{
  "response": "To register for an event:\n\n1. Navigate to the Events page...",
  "fallback": false
}
```

## Usage

### For Users
1. Click the purple chat button in the bottom-right corner
2. Type your question or click a suggested question
3. Get instant help and guidance
4. Continue the conversation as needed

### For Developers

#### Frontend Component
Located at: `frontend/src/components/AIChatbot.tsx`

The component is automatically included in the App.tsx and appears on all pages.

#### Backend Controller
Located at: `backend/src/controllers/chatbotController.js`

Main function: `chatWithBot(req, res)`
- Handles chat requests
- Integrates with OpenAI API
- Falls back to rule-based responses on error

#### API Client
Located at: `frontend/src/api/chatbot.ts`

Export: `sendChatMessage(message, conversationHistory)`

## Customization

### Adding New Knowledge
Edit the `SYSTEM_PROMPT` in `backend/src/controllers/chatbotController.js`:

```javascript
const SYSTEM_PROMPT = `You are a helpful assistant for Event Horizon...
[Add your custom information here]
`;
```

### Updating Suggested Questions
Edit `SUGGESTED_QUESTIONS` array in `frontend/src/components/AIChatbot.tsx`:

```typescript
const SUGGESTED_QUESTIONS = [
  'Your custom question 1',
  'Your custom question 2',
  // ...
];
```

### Styling
The chatbot uses Material-UI components with custom styling. Modify styles in the component's `sx` props.

## Cost Considerations

### With OpenAI API
- Uses GPT-3.5-turbo model
- Cost: ~$0.002 per 1000 tokens
- Average conversation: 500-1000 tokens
- Estimated cost: $0.001-$0.002 per conversation
- Monthly cost for 1000 users: ~$10-20

### Without OpenAI API (Fallback)
- Free, using rule-based responses
- Limited to predefined answers
- Still very helpful for common questions

## Troubleshooting

### Chatbot not responding
1. Check backend is running
2. Check browser console for errors
3. Verify API endpoint is accessible
4. Check if OpenAI API key is valid (if using)

### Getting fallback responses
- This is normal if OpenAI API key is not configured
- Fallback responses are still intelligent and helpful
- Add API key for full natural language understanding

### Rate limiting
If you hit OpenAI rate limits:
1. Implement caching for common questions
2. Add request throttling
3. Upgrade your OpenAI plan

## Future Enhancements
- [ ] User-specific context (logged in user info)
- [ ] Event-specific help (contextual assistance on event pages)
- [ ] Multi-language support
- [ ] Voice input/output
- [ ] Chat history persistence
- [ ] Admin analytics dashboard
- [ ] Custom training on platform documentation
- [ ] Integration with notification system

## Files Modified/Created

### Backend
- `backend/src/controllers/chatbotController.js` - New
- `backend/src/routes/chatbotRoutes.js` - New
- `backend/src/app.js` - Modified (added chatbot routes)
- `backend/.env` - Modified (added OPENAI_API_KEY)
- `backend/package.json` - Modified (added openai dependency)

### Frontend
- `frontend/src/components/AIChatbot.tsx` - New
- `frontend/src/api/chatbot.ts` - New
- `frontend/src/App.tsx` - Modified (added AIChatbot component)
