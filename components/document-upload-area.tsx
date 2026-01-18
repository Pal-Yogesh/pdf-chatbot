"use client"

import type React from "react"
import { useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Upload, CheckCircle2, Loader2, AlertCircle } from "lucide-react"

interface DocumentUploadAreaProps {
  onDocumentUpload: (document: any) => void
}

type UploadStatus = "idle" | "uploading" | "processing" | "success" | "error"

export function DocumentUploadArea({ onDocumentUpload }: DocumentUploadAreaProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [status, setStatus] = useState<UploadStatus>("idle")
  const [error, setError] = useState<string | null>(null)
  const [progress, setProgress] = useState<string>("")

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = () => {
    setIsDragging(false)
  }

  const processFiles = async (files: FileList) => {
    setStatus("uploading")
    setError(null)
    setProgress("Preparing upload...")

    try {
      for (const file of files) {
        if (file.type !== "application/pdf") {
          throw new Error("Please upload PDF files only")
        }

        if (file.size > 50 * 1024 * 1024) {
          throw new Error("File size must be less than 50MB")
        }

        const supabase = createClient()
        const fileName = `${Date.now()}-${file.name}`

        // Step 1: Upload to storage
        setProgress(`Uploading ${file.name}...`)
        const { error: uploadError } = await supabase.storage
          .from("pdfs")
          .upload(fileName, file, {
            cacheControl: "3600",
            upsert: false,
          })

        if (uploadError) {
          throw new Error(`Storage upload failed: ${uploadError.message}`)
        }

        // Step 2: Create document record
        setProgress("Creating document record...")
        const { data: docData, error: dbError } = await supabase
          .from("documents")
          .insert({
            file_name: file.name,
            file_size: file.size,
            file_path: fileName,
            mime_type: file.type,
            processed: false,
          })
          .select()
          .single()

        if (dbError) {
          await supabase.storage.from("pdfs").remove([fileName])
          throw new Error(`Database insert failed: ${dbError.message}`)
        }

        // Step 3: Process document (extract text, generate embeddings)
        setStatus("processing")
        setProgress("Processing PDF and generating embeddings...")

        const formData = new FormData()
        formData.append("file", file)
        formData.append("documentId", docData.id)

        const processResponse = await fetch("/api/upload-document", {
          method: "POST",
          body: formData,
        })

        if (!processResponse.ok) {
          const errorData = await processResponse.json()
          throw new Error(errorData.error || "Failed to process document")
        }

        const processResult = await processResponse.json()

        // Update document with processing results
        const updatedDoc = {
          ...docData,
          processed: true,
          total_pages: processResult.pages,
        }

        setStatus("success")
        setProgress(`Successfully processed! Created ${processResult.chunksCreated} searchable chunks.`)
        onDocumentUpload(updatedDoc)

        // Reset after success
        setTimeout(() => {
          setStatus("idle")
          setProgress("")
        }, 3000)
      }
    } catch (err) {
      console.error("[Upload Error]:", err)
      setStatus("error")
      setError(err instanceof Error ? err.message : "Upload failed")
      setProgress("")
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    if (e.dataTransfer.files && status === "idle") {
      processFiles(e.dataTransfer.files)
    }
  }

  const isProcessing = status === "uploading" || status === "processing"

  return (
    <div
      className={`border-2 border-dashed rounded-xl p-12 text-center transition-all duration-300 ${
        isDragging
          ? "border-emerald-500 bg-emerald-500/10 scale-[1.02]"
          : status === "success"
            ? "border-emerald-500 bg-emerald-500/5"
            : status === "error"
              ? "border-red-500 bg-red-500/5"
              : "border-zinc-700 hover:border-zinc-500 hover:bg-zinc-900/50"
      } ${isProcessing ? "pointer-events-none" : "cursor-pointer"}`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={() => !isProcessing && document.getElementById("file-input")?.click()}
    >
      <input
        id="file-input"
        type="file"
        accept=".pdf"
        multiple
        className="hidden"
        onChange={(e) => e.target.files && processFiles(e.target.files)}
        disabled={isProcessing}
      />

      <div className="flex flex-col items-center gap-4">
        {status === "idle" && (
          <>
            <div className="p-4 rounded-full bg-zinc-800">
              <Upload className="w-8 h-8 text-zinc-400" />
            </div>
            <div>
              <h3 className="font-semibold text-lg mb-1">Drop PDFs here or click to browse</h3>
              <p className="text-sm text-zinc-500">Supports PDF files up to 50MB</p>
            </div>
          </>
        )}

        {isProcessing && (
          <>
            <div className="p-4 rounded-full bg-emerald-500/20">
              <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
            </div>
            <div>
              <h3 className="font-semibold text-lg mb-1">
                {status === "uploading" ? "Uploading..." : "Processing with AI..."}
              </h3>
              <p className="text-sm text-zinc-400">{progress}</p>
            </div>
          </>
        )}

        {status === "success" && (
          <>
            <div className="p-4 rounded-full bg-emerald-500/20">
              <CheckCircle2 className="w-8 h-8 text-emerald-500" />
            </div>
            <div>
              <h3 className="font-semibold text-lg mb-1 text-emerald-500">Upload Complete!</h3>
              <p className="text-sm text-zinc-400">{progress}</p>
            </div>
          </>
        )}

        {status === "error" && (
          <>
            <div className="p-4 rounded-full bg-red-500/20">
              <AlertCircle className="w-8 h-8 text-red-500" />
            </div>
            <div>
              <h3 className="font-semibold text-lg mb-1 text-red-500">Upload Failed</h3>
              <p className="text-sm text-red-400 mb-3">{error}</p>
              <Button variant="outline" size="sm" onClick={() => setStatus("idle")}>
                Try Again
              </Button>
            </div>
          </>
        )}

        {status === "idle" && (
          <Button variant="outline" className="mt-2 text-black">
            Select Files
          </Button>
        )}
      </div>
    </div>
  )
}
