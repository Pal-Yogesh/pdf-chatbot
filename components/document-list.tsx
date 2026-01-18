"use client"

import { FileText, CheckCircle2, Clock, AlertCircle } from "lucide-react"

interface Document {
  id: string
  file_name: string
  file_size: number
  processed: boolean
  total_pages?: number
  error_message?: string
}

interface DocumentListProps {
  documents: Document[]
  onSelect?: (doc: Document) => void
  selectedId?: string | null
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + " B"
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB"
  return (bytes / (1024 * 1024)).toFixed(1) + " MB"
}

export function DocumentList({ documents, onSelect, selectedId }: DocumentListProps) {
  if (documents.length === 0) {
    return (
      <p className="text-sm text-zinc-600 py-2">No documents uploaded</p>
    )
  }

  return (
    <div className="space-y-2">
      {documents.map((doc) => (
        <button
          key={doc.id}
          onClick={() => doc.processed && onSelect?.(doc)}
          disabled={!doc.processed && !doc.error_message}
          className={`w-full flex items-start gap-2 p-2 rounded-lg transition-colors text-left ${
            selectedId === doc.id
              ? "bg-emerald-500/10 border border-emerald-500/20"
              : "bg-zinc-800/50 hover:bg-zinc-800 border border-transparent"
          } ${!doc.processed && !doc.error_message ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
        >
          <FileText className={`w-4 h-4 mt-0.5 shrink-0 ${selectedId === doc.id ? "text-emerald-500" : "text-zinc-400"}`} />
          <div className="flex-1 min-w-0">
            <p className={`text-sm font-medium truncate ${selectedId === doc.id ? "text-emerald-400" : "text-zinc-200"}`} title={doc.file_name}>
              {doc.file_name}
            </p>
            <div className="flex items-center gap-2 text-xs text-zinc-500">
              <span>{formatFileSize(doc.file_size)}</span>
              {doc.total_pages && <span>• {doc.total_pages} pages</span>}
            </div>
          </div>
          <div className="shrink-0">
            {doc.processed ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            ) : doc.error_message ? (
              <AlertCircle className="w-4 h-4 text-red-500" />
            ) : (
              <Clock className="w-4 h-4 text-yellow-500 animate-pulse" />
            )}
          </div>
        </button>
      ))}
    </div>
  )
}
