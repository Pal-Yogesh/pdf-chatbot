/**
 * Extract text from PDF buffer using pdfjs-dist
 * Pointing to the worker explicitly for Node.js compatibility
 */
export async function extractTextFromPDF(buffer: Buffer): Promise<{ text: string; numPages: number }> {
  try {
    // Dynamic import of the legacy build
    const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
    
    // In Node.js, we must point to the worker specifically to avoid the "No workerSrc" error
    // We can use the mjs worker from the legacy build
    const pdfjsWorker = await import("pdfjs-dist/legacy/build/pdf.worker.mjs");
    (pdfjs as any).GlobalWorkerOptions.workerSrc = pdfjsWorker;
    
    // Convert Buffer to Uint8Array for pdfjs
    const uint8Array = new Uint8Array(buffer)
    
    // Load the PDF document
    const loadingTask = pdfjs.getDocument({
      data: uint8Array,
      useSystemFonts: true,
      verbosity: 0
    })
    
    const pdfDoc = await loadingTask.promise
    const numPages = pdfDoc.numPages
    
    console.log(`[PDFExtractor] PDF loaded successfully with ${numPages} pages`)
    
    // Extract text from all pages
    const textParts: string[] = []
    
    for (let pageNum = 1; pageNum <= numPages; pageNum++) {
      try {
        const page = await pdfDoc.getPage(pageNum)
        const textContent = await page.getTextContent()
        
        const pageText = textContent.items
          .map((item: any) => item.str || "")
          .join(" ")
        
        textParts.push(`\n--- Page ${pageNum} ---\n${pageText}`)
      } catch (pageError) {
        console.warn(`[PDFExtractor] Error extracting page ${pageNum}:`, pageError)
      }
    }
    
    const fullText = textParts.join("\n")
    
    return {
      text: fullText,
      numPages
    }
  } catch (error) {
    console.error("[PDFExtractor] Extraction failed:", error)
    
    // Last resort fallback
    try {
      const rawText = buffer.toString('utf-8').replace(/[^\x20-\x7E\n\r\t]/g, ' ')
      if (rawText.length > 500) {
        return {
          text: rawText,
          numPages: 1
        }
      }
    } catch (e) {}
    
    throw new Error(`Failed to extract text from PDF: ${error instanceof Error ? error.message : "Unknown error"}`)
  }
}
