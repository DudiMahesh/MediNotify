import { aiService } from '../integrations/ai/gemini.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const aiController = {
  getHistory: asyncHandler(async (req, res) => {
    const history = await aiService.getChatHistory(req.user.id);
    return sendSuccess(res, { data: { history }, message: 'Chat history retrieved' });
  }),

  sendMessage: asyncHandler(async (req, res) => {
    const { message } = req.body;
    if (!message) {
      return res.status(400).json({ success: false, message: 'Message is required' });
    }
    
    const aiMessage = await aiService.sendMessage(req.user.id, message);
    return sendSuccess(res, { data: { message: aiMessage }, message: 'Response generated' });
  })
};
