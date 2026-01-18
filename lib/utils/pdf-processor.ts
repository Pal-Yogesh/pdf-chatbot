import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters"

/**
 * Split PDF text into chunks for processing and embedding
 */
export async function splitTextIntoChunks(text: string, chunkSize = 1000, chunkOverlap = 200) {
  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize,
    chunkOverlap,
    separators: ["\n\n", "\n", " ", ""],
  })

  return await splitter.splitText(text)
}

/**
 * Extract page number from text if available
 */
export function extractPageNumber(text: string): number | null {
  const match = text.match(/Page (\d+)/i)
  return match ? Number.parseInt(match[1], 10) : null
}
