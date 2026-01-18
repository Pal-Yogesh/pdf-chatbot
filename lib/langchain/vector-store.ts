import { createClient } from "@/lib/supabase/server"
import { generateEmbedding } from "./embeddings"

interface SearchResult {
  id: string
  document_id: string
  content: string
  page_number: number | null
  similarity: number
}

/**
 * Perform semantic search on document chunks using pgvector
 * Falls back to basic text search if vector search is not available
 */
export async function searchDocuments(
  query: string,
  documentIds: string[],
  limit = 5,
  similarityThreshold = 0.3
): Promise<SearchResult[]> {
  const supabase = await createClient()

  try {
    // Generate embedding for the query
    console.log("[VectorStore] Generating query embedding...")
    const queryEmbedding = await generateEmbedding(query)
    console.log("[VectorStore] Query embedding generated, dimensions:", queryEmbedding.length)

    // Try using the RPC function for vector similarity search
    const { data, error } = await supabase.rpc("match_document_chunks", {
      query_embedding: queryEmbedding,
      match_count: limit,
      filter_document_ids: documentIds,
      similarity_threshold: similarityThreshold,
    })

    if (error) {
      console.warn("[VectorStore] RPC error, falling back to basic search:", error.message)
      return await fallbackSearch(supabase, query, documentIds, limit)
    }

    console.log("[VectorStore] Vector search found", data?.length || 0, "results")
    return data || []
  } catch (error) {
    console.error("[VectorStore] Vector search failed:", error)
    // Fallback to basic text search
    return await fallbackSearch(supabase, query, documentIds, limit)
  }
}

/**
 * Fallback search using simple text matching when vector search is unavailable
 */
async function fallbackSearch(
  supabase: Awaited<ReturnType<typeof createClient>>,
  query: string,
  documentIds: string[],
  limit: number
): Promise<SearchResult[]> {
  console.log("[VectorStore] Using fallback text search...")
  
  // Get chunks from the specified documents
  const { data, error } = await supabase
    .from("document_chunks")
    .select("id, document_id, content, page_number")
    .in("document_id", documentIds)
    .limit(limit * 3) // Get more to filter
  
  if (error) {
    console.error("[VectorStore] Fallback search error:", error)
    throw error
  }

  if (!data || data.length === 0) {
    console.log("[VectorStore] No chunks found for documents:", documentIds)
    return []
  }

  // Simple keyword matching as fallback
  const queryWords = query.toLowerCase().split(/\s+/)
  const scored = data.map(chunk => {
    const contentLower = chunk.content.toLowerCase()
    const matchScore = queryWords.filter(word => contentLower.includes(word)).length / queryWords.length
    return {
      ...chunk,
      similarity: matchScore
    }
  })

  // Sort by match score and take top results
  const results = scored
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, limit)

  console.log("[VectorStore] Fallback search found", results.length, "results")
  return results
}

/**
 * Get all document chunks for a specific document
 */
export async function getDocumentChunks(documentId: string) {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from("document_chunks")
    .select("*")
    .eq("document_id", documentId)
    .order("chunk_index", { ascending: true })

  if (error) throw error
  return data
}
