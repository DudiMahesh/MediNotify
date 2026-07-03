import { GoogleGenerativeAI } from '@google/generative-ai';
import { prisma } from '../../config/prisma.js';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

export class AIService {
  constructor() {
    this.model = genAI.getGenerativeModel({ model: process.env.GEMINI_MODEL || 'gemini-1.5-flash' });
    this.systemPrompt = `You are MediNotify AI, a helpful and empathetic health assistant. 
    You help users understand their medicine schedules, potential side effects, and general wellness tips.
    Do not give professional medical advice. Always advise consulting a doctor for serious issues.`;
  }

  async getChatHistory(userId) {
    return prisma.aIChatHistory.findMany({
      where: { userId },
      orderBy: { createdAt: 'asc' }
    });
  }

  async sendMessage(userId, message) {
    // 1. Save user message to history
    await prisma.aIChatHistory.create({
      data: {
        userId,
        role: 'USER',
        message
      }
    });

    // 2. Fetch recent context for the conversation (last 10 messages)
    const history = await prisma.aIChatHistory.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 10
    });
    
    // Reverse to chronological
    history.reverse();
    
    // Format for Gemini
    const contents = history.map(msg => ({
      role: msg.role === 'USER' ? 'user' : 'model',
      parts: [{ text: msg.message }]
    }));

    // Start a chat session using the model and current contents
    const chat = this.model.startChat({
      history: contents.slice(0, -1), // Everything except the latest message which we send now
      systemInstruction: { role: 'system', parts: [{ text: this.systemPrompt }] }
    });

    // 3. Send message to Gemini
    const result = await chat.sendMessage(message);
    const responseText = result.response.text();
    const tokenCount = result.response.usageMetadata?.totalTokenCount || 0;

    // 4. Save AI response
    const aiMessage = await prisma.aIChatHistory.create({
      data: {
        userId,
        role: 'ASSISTANT',
        message: responseText,
        tokens: tokenCount
      }
    });

    return aiMessage;
  }
}

export const aiService = new AIService();
