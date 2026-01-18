"use client"

import { useState, useCallback, useEffect } from "react"
import { DocumentUploadArea } from "@/components/document-upload-area"
import { DocumentList } from "@/components/document-list"
import { ChatInterface } from "@/components/chat-interface"
import { Button } from "@/components/ui/button"
import { FileText, MessageSquare, Sparkles, ArrowRight } from "lucide-react"
import { createClient } from "@/lib/supabase/client"

export default function Home() {
  const [documents, setDocuments] = useState<any[]>([])
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null)
  const [showAllChat, setShowAllChat] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  // Load documents on mount
  useEffect(() => {
    const loadData = async () => {
      try {
        const supabase = createClient()
        const { data: docs } = await supabase
          .from("documents")
          .select("*")
          .order("created_at", { ascending: false })

        if (docs) setDocuments(docs)
      } catch (error) {
        console.error("Error loading documents:", error)
      } finally {
        setIsLoading(false)
      }
    }

    loadData()
  }, [])

  const handleDocumentUpload = useCallback((newDoc: any) => {
    setDocuments((prev) => [newDoc, ...prev])
  }, [])

  const processedDocs = documents.filter((d) => d.processed)
  
  // Get the currently active document context for chat
  const activeChatDocs = selectedDocId 
    ? processedDocs.filter(d => d.id === selectedDocId)
    : processedDocs;

  const handleSelectDocument = (doc: any) => {
    setSelectedDocId(doc.id)
    setShowAllChat(false)
  }

  const handleStartAllChat = () => {
    setSelectedDocId(null)
    setShowAllChat(true)
  }

  if (isLoading) {
    return (
      <div className="flex h-screen bg-zinc-950 text-zinc-100 items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full mx-auto mb-4" />
          <p className="text-zinc-500">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-screen bg-zinc-950 text-zinc-100">
      {/* Sidebar */}
      <div className="w-72 border-r border-zinc-800 bg-zinc-900/50 flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-zinc-800">
          <div className="flex items-center gap-2 mb-4">
            <div className="p-2 rounded-lg bg-linear-to-br from-emerald-500 to-teal-600">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <h1 className="font-bold text-lg">PDF Chatbot</h1>
          </div>
          
          {processedDocs.length > 0 && (
            <Button
              className={`w-full gap-2 ${showAllChat && !selectedDocId ? "bg-emerald-600" : "bg-zinc-800 hover:bg-zinc-700"} text-white transition-colors`}
              onClick={handleStartAllChat}
            >
              <MessageSquare className="w-4 h-4" />
              Chat with All
            </Button>
          )}
        </div>

        {/* Documents Section */}
        <div className="flex-1 overflow-y-auto p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2 text-xs text-zinc-500 uppercase font-semibold">
              <FileText className="w-4 h-4" />
              Documents ({processedDocs.length})
            </div>
            {processedDocs.length > 0 && (
              <button 
                onClick={() => { setSelectedDocId(null); setShowAllChat(false); }}
                className="text-[10px] text-zinc-600 hover:text-emerald-500 uppercase font-bold"
              >
                Upload New
              </button>
            )}
          </div>
          <DocumentList 
            documents={documents} 
            onSelect={handleSelectDocument}
            selectedId={selectedDocId}
          />
        </div>

        {/* Instructions */}
        <div className="p-4 border-t border-zinc-800">
          <div className="text-xs text-zinc-500 space-y-2">
            <p className="font-semibold text-zinc-400">Tips:</p>
            <p>• Click a doc to chat with it specifically</p>
            <p>• Use "Chat with All" for multi-doc analysis</p>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {(showAllChat || selectedDocId) && processedDocs.length > 0 ? (
          <ChatInterface
            conversationId={null}
            documents={activeChatDocs}
            onBack={() => { setSelectedDocId(null); setShowAllChat(false); }}
          />
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center gap-8 p-8">
            <div className="text-center max-w-lg">
              <div className="inline-flex p-4 rounded-2xl bg-linear-to-br from-emerald-500/20 to-teal-600/20 mb-6">
                <Sparkles className="w-12 h-12 text-emerald-400" />
              </div>
              <h1 className="text-4xl font-bold mb-3 bg-linear-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent">
                AI Document Chatbot
              </h1>
              <p className="text-zinc-400 text-lg mb-2">
                Select a document from the sidebar or upload a new one to start.
              </p>
              <p className="text-zinc-500 text-sm">
                Powered by LangChain + Google Gemini
              </p>
            </div>

            <div className="w-full max-w-xl">
              <DocumentUploadArea onDocumentUpload={handleDocumentUpload} />
            </div>

            {processedDocs.length > 0 && (
              <div className="text-center">
                <p className="text-zinc-500 mb-3">
                  ✓ {processedDocs.length} document{processedDocs.length > 1 ? "s" : ""} ready for questions
                </p>
                <Button
                  size="lg"
                  className="gap-2 bg-emerald-600 hover:bg-emerald-700"
                  onClick={handleStartAllChat}
                >
                  <MessageSquare className="w-5 h-5" />
                  Ask Questions about All
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
