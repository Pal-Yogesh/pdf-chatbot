"use client"

import type React from "react"
import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Send, ArrowLeft, Bot, User, FileText, Loader2, AlertCircle } from "lucide-react"

interface ChatInterfaceProps {
  conversationId: string | null
  documents: any[]
  onBack?: () => void
}

interface Source {
  page: number | null
  excerpt: string
  similarity: number
}

interface Message {
  id: string
  role: "user" | "assistant"
  content: string
  sources?: Source[]
  created_at: string
}

export function ChatInterface({ conversationId, documents, onBack }: ChatInterfaceProps) {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || isLoading) return

    const userMessage = input.trim()
    setInput("")
    setError(null)

    const newUserMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: userMessage,
      created_at: new Date().toISOString(),
    }

    setMessages((prev) => [...prev, newUserMessage])
    setIsLoading(true)

    try {
      console.log("[Chat] Sending message:", userMessage)
      console.log("[Chat] Document IDs:", documents.map((d) => d.id))

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId,
          message: userMessage,
          documentIds: documents.map((d) => d.id),
        }),
      })

      const data = await response.json()
      console.log("[Chat] Response:", data)

      if (!response.ok) {
        throw new Error(data.error || "Failed to send message")
      }

      const newAssistantMessage: Message = {
        id: Date.now().toString() + "a",
        role: "assistant",
        content: data.response,
        sources: data.sources,
        created_at: new Date().toISOString(),
      }

      setMessages((prev) => [...prev, newAssistantMessage])
    } catch (err) {
      console.error("[Chat] Error:", err)
      setError(err instanceof Error ? err.message : "Error sending message")
    } finally {
      setIsLoading(false)
    }
  }

  const handleSuggestionClick = (suggestion: string) => {
    setInput(suggestion)
  }

  return (
    <div className="flex flex-col h-full bg-zinc-950">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-zinc-800 bg-zinc-900/50">
        {onBack && (
          <Button variant="ghost" size="icon" onClick={onBack} className="text-zinc-400 hover:text-white">
            <ArrowLeft className="w-5 h-5" />
          </Button>
        )}
        <div className="flex-1">
          <h2 className="font-semibold">
            {documents.length === 1 
              ? `Chatting with: ${documents[0].file_name}` 
              : "Chat with Your Documents"}
          </h2>
          <p className="text-xs text-zinc-500">
            {documents.length} document{documents.length !== 1 ? "s" : ""} loaded • Ask anything!
          </p>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="p-4 rounded-full bg-zinc-800 mb-4">
              <Bot className="w-8 h-8 text-emerald-400" />
            </div>
            <h3 className="font-semibold text-lg mb-2">Ready to answer your questions!</h3>
            <p className="text-zinc-500 max-w-sm mb-6">
              I can summarize documents, find specific information, explain concepts, and answer questions based on your PDFs.
            </p>
            <div className="flex flex-wrap gap-2 justify-center max-w-md">
              {[
                "Summarize this document",
                "What are the main topics?",
                "Explain the key concepts",
                "What conclusions are drawn?",
              ].map((suggestion) => (
                <button
                  key={suggestion}
                  onClick={() => handleSuggestionClick(suggestion)}
                  className="px-3 py-2 text-sm bg-zinc-800 hover:bg-zinc-700 rounded-lg transition-colors border border-zinc-700 hover:border-zinc-600"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
          >
            {msg.role === "assistant" && (
              <div className="shrink-0 w-8 h-8 rounded-full bg-emerald-600 flex items-center justify-center">
                <Bot className="w-4 h-4 text-white" />
              </div>
            )}

            <div
              className={`max-w-2xl ${
                msg.role === "user"
                  ? "bg-emerald-600 text-white rounded-2xl rounded-tr-md px-4 py-3"
                  : "bg-zinc-800 text-zinc-100 rounded-2xl rounded-tl-md px-4 py-3"
              }`}
            >
              <p className="text-sm whitespace-pre-wrap leading-relaxed">{msg.content}</p>

              {/* Sources */}
              {msg.sources && msg.sources.length > 0 && (
                <div className="mt-3 pt-3 border-t border-zinc-700">
                  <p className="text-xs text-zinc-400 mb-2 flex items-center gap-1">
                    <FileText className="w-3 h-3" />
                    Sources from your documents:
                  </p>
                  <div className="space-y-1">
                    {msg.sources.map((source, i) => (
                      <div
                        key={i}
                        className="text-xs bg-zinc-900 rounded px-2 py-1.5 text-zinc-400"
                      >
                        <span className="text-emerald-400 font-medium">Page {source.page || "?"}</span>
                        <span className="mx-2">•</span>
                        <span>{source.similarity}% relevance</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {msg.role === "user" && (
              <div className="shrink-0 w-8 h-8 rounded-full bg-zinc-700 flex items-center justify-center">
                <User className="w-4 h-4 text-zinc-300" />
              </div>
            )}
          </div>
        ))}

        {isLoading && (
          <div className="flex gap-3">
            <div className="shrink-0 w-8 h-8 rounded-full bg-emerald-600 flex items-center justify-center">
              <Bot className="w-4 h-4 text-white" />
            </div>
            <div className="bg-zinc-800 rounded-2xl rounded-tl-md px-4 py-3">
              <div className="flex items-center gap-2 text-zinc-400">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span className="text-sm">Searching documents and generating answer...</span>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Error Message */}
      {error && (
        <div className="mx-4 mb-2 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm flex items-start gap-2">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <div>
            <p className="font-medium">Error</p>
            <p className="text-red-400/80">{error}</p>
          </div>
        </div>
      )}

      {/* Input Area */}
      <div className="border-t border-zinc-800 p-4 bg-zinc-900/50">
        <form onSubmit={handleSendMessage} className="flex gap-2">
          <Input
            placeholder="Ask a question about your documents..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isLoading || documents.length === 0}
            className="flex-1 bg-zinc-800 border-zinc-700 focus-visible:ring-emerald-500 placeholder:text-zinc-500"
          />
          <Button
            type="submit"
            disabled={isLoading || !input.trim() || documents.length === 0}
            className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
          </Button>
        </form>
        {documents.length === 0 && (
          <p className="text-xs text-zinc-500 mt-2">Upload a document first to start chatting</p>
        )}
      </div>
    </div>
  )
}
