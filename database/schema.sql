-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- Sessions table (main session metadata)
CREATE TABLE sessions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    therapist_id TEXT DEFAULT 'demo-therapist-123',
    filename TEXT NOT NULL,
    original_filename TEXT NOT NULL,
    audio_file_url TEXT NOT NULL,
    audio_file_type TEXT,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'transcribing', 'summarizing', 'vectorizing', 'completed', 'failed')),
    upload_timestamp TIMESTAMPTZ DEFAULT NOW()
);

-- Session details (transcript, summary, speakers)
CREATE TABLE session_details (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    session_id UUID REFERENCES sessions(id) ON DELETE CASCADE,
    transcript TEXT,
    summary TEXT,
    speaker_count INTEGER DEFAULT 2,
    speakers JSONB, -- Array of speaker segments
    UNIQUE(session_id)
);

-- Session vectors (embeddings for semantic search)
CREATE TABLE session_vectors (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    session_id UUID REFERENCES sessions(id) ON DELETE CASCADE,
    embedding vector(1536), -- OpenAI ada-002 dimensions
    vector_status TEXT DEFAULT 'pending' CHECK (vector_status IN ('pending', 'processing', 'completed', 'failed')),
    UNIQUE(session_id)
);

-- Indexes for performance
CREATE INDEX idx_sessions_upload_timestamp ON sessions(upload_timestamp DESC);
CREATE INDEX idx_sessions_status ON sessions(status);
CREATE INDEX idx_session_vectors_status ON session_vectors(vector_status);
CREATE INDEX idx_session_vectors_embedding ON session_vectors USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100); -- For semantic search
