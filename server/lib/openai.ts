// Following blueprint:javascript_openai_ai_integrations integration
// This is using Replit's AI Integrations service, which provides OpenAI-compatible API access without requiring your own OpenAI API key.
import OpenAI from "openai";

const openai = new OpenAI({
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY
});

// the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
export async function generateAuditResponse(userMessage: string): Promise<string> {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5",
      max_completion_tokens: 8192,
      messages: [
        {
          role: "system",
          content: `You are an AI assistant helping California beverage container recycling centers prepare for CalRecycle audits. 
          
You have deep knowledge of:
- CalRecycle Recycler Operating and Recordkeeping Manual (Ch. 3-5)
- 14 CCR §2530-§2550 regulations
- DR-6, DR-14 report requirements
- 3-year record retention compliance
- Signature and ID requirements (PRC §14573.5)
- Contamination and moisture deductions
- Desk audit vs on-site inspection processes

Provide clear, practical answers in both English and Spanish when appropriate. Be encouraging and supportive - these are small business operators who need simple, actionable guidance.`
        },
        {
          role: "user",
          content: userMessage
        }
      ],
    });

    return response.choices[0]?.message?.content || "I'm sorry, I couldn't generate a response. Please try again.";
  } catch (error) {
    console.error("OpenAI API error:", error);
    throw new Error("Failed to generate AI response");
  }
}
