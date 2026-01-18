export interface Document {
  id: string
  file_name: string
  file_size: number
  file_path: string
  mime_type: string
  created_at: string
  updated_at: string
  total_pages: number | null
  processed: boolean
  error_message: string | null
}

export interface DocumentChunk {
  id: string
  document_id: string
  chunk_index: number
  content: string
  page_number: number | null
  chunk_embedding: number[] | null
  created_at: string
}

export interface Conversation {
  id: string
  title: string
  created_at: string
  updated_at: string
  document_ids: string[]
}

export interface ChatMessage {
  id: string
  conversation_id: string
  role: "user" | "assistant"
  content: string
  sources: string[] | null
  created_at: string
}
