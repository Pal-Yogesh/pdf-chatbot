-- Complete Database Setup for AI PDF Chatbot
-- Run this script in Supabase SQL Editor

-- ============================================
-- Step 1: Enable required extensions
-- ============================================
CREATE EXTENSION IF NOT EXISTS vector;

-- ============================================
-- Step 2: Drop existing tables (clean slate)
-- ============================================
DROP TABLE IF EXISTS public.chat_messages CASCADE;
DROP TABLE IF EXISTS public.conversations CASCADE;
DROP TABLE IF EXISTS public.document_chunks CASCADE;
DROP TABLE IF EXISTS public.documents CASCADE;

-- ============================================
-- Step 3: Create tables
-- ============================================

-- Documents table: stores uploaded PDF metadata
CREATE TABLE public.documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  file_name TEXT NOT NULL,
  file_size INTEGER NOT NULL,
  file_path TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  total_pages INTEGER,
  processed BOOLEAN DEFAULT FALSE,
  error_message TEXT
);

-- Document chunks: stores text chunks with embeddings
CREATE TABLE public.document_chunks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
  chunk_index INTEGER NOT NULL,
  content TEXT NOT NULL,
  page_number INTEGER,
  chunk_embedding vector(768),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Conversations: stores chat sessions
CREATE TABLE public.conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  document_ids UUID[] DEFAULT ARRAY[]::UUID[]
);

-- Chat messages: stores individual messages
CREATE TABLE public.chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  sources TEXT[],
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- Step 4: Create indexes
-- ============================================
CREATE INDEX idx_document_chunks_document_id ON public.document_chunks(document_id);
CREATE INDEX idx_chat_messages_conversation_id ON public.chat_messages(conversation_id);
CREATE INDEX idx_documents_processed ON public.documents(processed);

-- Vector similarity index (using HNSW for better performance)
CREATE INDEX idx_document_chunks_embedding ON public.document_chunks 
  USING hnsw (chunk_embedding vector_cosine_ops);

-- ============================================
-- Step 5: Create vector search function
-- ============================================
CREATE OR REPLACE FUNCTION match_document_chunks(
  query_embedding vector(768),
  match_count INT DEFAULT 5,
  filter_document_ids UUID[] DEFAULT NULL,
  similarity_threshold FLOAT DEFAULT 0.3
)
RETURNS TABLE (
  id UUID,
  document_id UUID,
  content TEXT,
  page_number INT,
  similarity FLOAT
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    dc.id,
    dc.document_id,
    dc.content,
    dc.page_number,
    1 - (dc.chunk_embedding <=> query_embedding) AS similarity
  FROM public.document_chunks dc
  WHERE 
    dc.chunk_embedding IS NOT NULL
    AND (filter_document_ids IS NULL OR dc.document_id = ANY(filter_document_ids))
    AND 1 - (dc.chunk_embedding <=> query_embedding) > similarity_threshold
  ORDER BY dc.chunk_embedding <=> query_embedding
  LIMIT match_count;
END;
$$;

-- ============================================
-- Step 6: Enable Row Level Security
-- ============================================
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_chunks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;

-- ============================================
-- Step 7: Create RLS Policies (public access for single-user app)
-- ============================================
CREATE POLICY "Allow all access to documents" ON public.documents
  FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Allow all access to document chunks" ON public.document_chunks
  FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Allow all access to conversations" ON public.conversations
  FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Allow all access to chat messages" ON public.chat_messages
  FOR ALL USING (true) WITH CHECK (true);

-- ============================================
-- Step 8: Create Storage Bucket (run in Supabase Dashboard > Storage)
-- ============================================
-- NOTE: Create a storage bucket named 'pdfs' with public access
-- Go to Storage > New Bucket > Name: pdfs > Public: Yes

-- ============================================
-- Verification: Run these queries to verify setup
-- ============================================
-- SELECT * FROM pg_extension WHERE extname = 'vector';
-- SELECT table_name FROM information_schema.tables WHERE table_schema = 'public';
-- SELECT proname FROM pg_proc WHERE proname = 'match_document_chunks';

