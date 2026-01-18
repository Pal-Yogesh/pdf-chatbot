import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { splitTextIntoChunks, extractPageNumber } from "@/lib/utils/pdf-processor"
import { generateEmbeddings } from "@/lib/langchain/embeddings"
import { extractTextFromPDF } from "@/lib/utils/pdf-extractor"

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get("file") as File
    const documentId = formData.get("documentId") as string

    if (!file || !documentId) {
      return NextResponse.json({ error: "Missing file or documentId" }, { status: 400 })
    }

    console.log(`[Upload] Processing document: ${file.name} (ID: ${documentId})`)

    // Parse PDF and extract text
    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)
    
    console.log(`[Upload] Parsing PDF (${buffer.length} bytes)...`)
    const { text: fullText, numPages: totalPages } = await extractTextFromPDF(buffer)

    console.log(`[Upload] Extracted ${totalPages} pages, ${fullText.length} characters`)

    if (!fullText || fullText.trim().length === 0) {
      throw new Error("Could not extract text from PDF. The file might be scanned or image-based.")
    }

    // Split text into chunks
    const chunks = await splitTextIntoChunks(fullText, 1000, 200)
    console.log(`[Upload] Created ${chunks.length} chunks`)

    // Generate embeddings for all chunks using Google AI
    console.log("[Upload] Generating embeddings with Google AI...")
    const embeddings = await generateEmbeddings(chunks)
    console.log(`[Upload] Generated ${embeddings.length} embeddings`)

    const supabase = await createClient()

    // Insert chunks with embeddings into database
    const chunkData = chunks.map((chunk: string, index: number) => ({
      document_id: documentId,
      chunk_index: index,
      content: chunk,
      page_number: extractPageNumber(chunk) || Math.ceil((index + 1) / 3),
      chunk_embedding: embeddings[index],
    }))

    // Insert in batches to avoid payload size limits
    const batchSize = 20
    for (let i = 0; i < chunkData.length; i += batchSize) {
      const batch = chunkData.slice(i, i + batchSize)
      console.log(`[Upload] Inserting batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(chunkData.length / batchSize)}`)
      
      const { error: insertError } = await supabase.from("document_chunks").insert(batch)

      if (insertError) {
        console.error("[Upload] Chunk insert error:", insertError)
        throw new Error(`Failed to save document chunks: ${insertError.message}`)
      }
    }

    console.log("[Upload] Chunks inserted successfully")

    // Update document as processed
    const { error: updateError } = await supabase
      .from("documents")
      .update({
        processed: true,
        total_pages: totalPages,
      })
      .eq("id", documentId)

    if (updateError) {
      console.error("[Upload] Document update error:", updateError)
      throw updateError
    }

    console.log("[Upload] Document marked as processed ✓")

    return NextResponse.json({
      success: true,
      chunksCreated: chunks.length,
      pages: totalPages,
    })
  } catch (error) {
    console.error("[Upload] Error:", error)

    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to process document" },
      { status: 500 }
    )
  }
}
