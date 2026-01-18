import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { processQuestion } from "@/lib/langchain/rag-chain"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { conversationId, message, documentIds } = body

    console.log("[Chat API] Received request:", { conversationId, message, documentIds })

    if (!message) {
      return NextResponse.json(
        { error: "Message is required" },
        { status: 400 }
      )
    }

    if (!documentIds || documentIds.length === 0) {
      return NextResponse.json(
        { error: "At least one document is required" },
        { status: 400 }
      )
    }

    console.log(`[Chat API] Processing question for conversation ${conversationId}`)
    console.log(`[Chat API] Document IDs: ${documentIds.join(", ")}`)

    // Process the question using RAG with LangChain
    const { answer, sources } = await processQuestion(message, documentIds)

    console.log(`[Chat API] Generated answer with ${sources.length} sources`)

    const supabase = await createClient()

    // Save messages to database if conversation exists
    if (conversationId) {
      try {
        const { error: msgError } = await supabase.from("chat_messages").insert([
          {
            conversation_id: conversationId,
            role: "user",
            content: message,
          },
          {
            conversation_id: conversationId,
            role: "assistant",
            content: answer,
            sources: sources.map((s) => `Page ${s.pageNumber || "?"}`),
          },
        ])

        if (msgError) {
          console.error("[Chat API] Message insert error:", msgError)
          // Don't throw - we still want to return the response
        }
      } catch (dbError) {
        console.error("[Chat API] Database error:", dbError)
        // Continue without saving to DB
      }
    }

    return NextResponse.json({
      response: answer,
      sources: sources.map((s) => ({
        page: s.pageNumber,
        excerpt: s.content,
        similarity: Math.round(s.similarity * 100),
      })),
    })
  } catch (error) {
    console.error("[Chat API] Error:", error)
    
    const errorMessage = error instanceof Error ? error.message : "Failed to process message"
    
    // Provide more helpful error messages
    if (errorMessage.includes("GOOGLE_API_KEY")) {
      return NextResponse.json(
        { error: "Google API key is not configured. Please add GOOGLE_API_KEY to your .env file." },
        { status: 500 }
      )
    }
    
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    )
  }
}
