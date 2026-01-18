import { ChatGoogleGenerativeAI, GoogleGenerativeAIEmbeddings } from "@langchain/google-genai"

/**
 * Get the Google Gemini chat model instance
 */
export function getChatModel() {
  const apiKey = process.env.GOOGLE_API_KEY
  
  if (!apiKey) {
    throw new Error("GOOGLE_API_KEY environment variable is not set. Please add it to your .env file.")
  }
  
  return new ChatGoogleGenerativeAI({
    model: "gemini-2.5-flash",
    apiKey,
    temperature: 0.3,
    maxOutputTokens: 2048,
  })
}

/**
 * Get the Google embeddings model for vector search
 * Using text-embedding-004 which produces 768-dimensional vectors
 */
export function getEmbeddingsModel() {
  const apiKey = process.env.GOOGLE_API_KEY
  
  if (!apiKey) {
    throw new Error("GOOGLE_API_KEY environment variable is not set. Please add it to your .env file.")
  }
  
  return new GoogleGenerativeAIEmbeddings({
    model: "text-embedding-004",
    apiKey,
  })
}
