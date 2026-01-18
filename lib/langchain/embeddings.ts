import { getEmbeddingsModel } from "./config"

/**
 * Generate embeddings for a single text
 */
export async function generateEmbedding(text: string): Promise<number[]> {
  const model = getEmbeddingsModel()
  return await model.embedQuery(text)
}

/**
 * Generate embeddings for multiple texts in batch
 */
export async function generateEmbeddings(texts: string[]): Promise<number[][]> {
  const model = getEmbeddingsModel()
  return await model.embedDocuments(texts)
}

