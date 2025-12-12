import { api } from './client'

export interface ChatMessage {
  text: string
  sender: 'user' | 'bot'
}

export async function sendChatMessage(message: string, conversationHistory: ChatMessage[]) {
  return api<{ response: string; fallback?: boolean }>('/api/chatbot/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, conversationHistory })
  })
}
