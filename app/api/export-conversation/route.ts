import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function POST(request: NextRequest) {
  try {
    const { conversationId } = await request.json()

    const supabase = await createClient()

    // Fetch conversation and all messages
    const { data: conversation, error: convError } = await supabase
      .from("conversations")
      .select("*")
      .eq("id", conversationId)
      .single()

    if (convError) throw convError

    const { data: messages, error: msgError } = await supabase
      .from("chat_messages")
      .select("*")
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: true })

    if (msgError) throw msgError

    // Format as markdown or text
    let content = `# ${conversation.title}\n\n`
    content += `Created: ${new Date(conversation.created_at).toLocaleString()}\n\n`
    content += "---\n\n"

    messages?.forEach((msg) => {
      const role = msg.role === "user" ? "You" : "Assistant"
      content += `**${role}:** ${msg.content}\n\n`
      if (msg.sources?.length) {
        content += `*Sources: ${msg.sources.join(", ")}*\n\n`
      }
    })

    // Return as downloadable file
    return new NextResponse(content, {
      headers: {
        "Content-Type": "text/markdown",
        "Content-Disposition": `attachment; filename="${conversation.title}-${Date.now()}.md"`,
      },
    })
  } catch (error) {
    console.error("Export error:", error)
    return NextResponse.json({ error: "Failed to export conversation" }, { status: 500 })
  }
}
