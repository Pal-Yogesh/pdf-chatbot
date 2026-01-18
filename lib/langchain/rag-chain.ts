import { getChatModel } from "./config"
import { searchDocuments } from "./vector-store"
import { StringOutputParser } from "@langchain/core/output_parsers"
import { ChatPromptTemplate } from "@langchain/core/prompts"

const SYSTEM_TEMPLATE = `You are a helpful AI assistant that answers questions about documents. 
You will be provided with relevant excerpts from uploaded PDF documents.

Instructions:
- Answer the user's question based ONLY on the provided document content
- If the answer is not found in the documents, clearly say "I couldn't find this information in the uploaded documents"
- Be concise but thorough in your responses
- Quote relevant passages when appropriate
- If asked for a summary, provide a clear and organized summary
- Always cite which page the information came from when available

Document Content:
{context}
`

const HUMAN_TEMPLATE = `{question}`

interface RAGResponse {
  answer: string
  sources: { content: string; pageNumber: number | null; similarity: number }[]
}

/**
 * Process a question using RAG (Retrieval-Augmented Generation)
 */
export async function processQuestion(
  question: string,
  documentIds: string[]
): Promise<RAGResponse> {
  console.log("[RAG] Processing question:", question)
  console.log("[RAG] Document IDs:", documentIds)

  // Step 1: Retrieve relevant document chunks
  console.log("[RAG] Step 1: Retrieving relevant chunks...")
  const relevantChunks = await searchDocuments(question, documentIds, 5, 0.2)
  console.log("[RAG] Found", relevantChunks.length, "relevant chunks")

  // Step 2: Build context from retrieved chunks
  let context: string
  if (relevantChunks.length === 0) {
    console.log("[RAG] No chunks found, using empty context")
    context = "No relevant document content was found for this query."
  } else {
    context = relevantChunks
      .map((chunk, i) => {
        const pageInfo = chunk.page_number ? `[Page ${chunk.page_number}]` : ""
        return `--- Document Excerpt ${i + 1} ${pageInfo} ---\n${chunk.content}`
      })
      .join("\n\n")
    console.log("[RAG] Context built, length:", context.length, "characters")
  }

  // Step 3: Create the prompt template
  console.log("[RAG] Step 3: Creating prompt...")
  const prompt = ChatPromptTemplate.fromMessages([
    ["system", SYSTEM_TEMPLATE],
    ["human", HUMAN_TEMPLATE],
  ])

  // Step 4: Get the chat model and create the chain
  console.log("[RAG] Step 4: Getting Gemini chat model...")
  const model = getChatModel()
  const outputParser = new StringOutputParser()

  const chain = prompt.pipe(model).pipe(outputParser)

  // Step 5: Generate the response
  console.log("[RAG] Step 5: Generating response with Gemini...")
  const answer = await chain.invoke({
    context,
    question,
  })
  console.log("[RAG] Response generated successfully")

  return {
    answer,
    sources: relevantChunks.map((chunk) => ({
      content: chunk.content.length > 200 ? chunk.content.substring(0, 200) + "..." : chunk.content,
      pageNumber: chunk.page_number,
      similarity: chunk.similarity,
    })),
  }
}

/**
 * Generate a summary of document(s)
 */
export async function summarizeDocuments(documentIds: string[]): Promise<string> {
  return processQuestion(
    "Please provide a comprehensive summary of the main topics and key points covered in these documents.",
    documentIds
  ).then((res) => res.answer)
}
