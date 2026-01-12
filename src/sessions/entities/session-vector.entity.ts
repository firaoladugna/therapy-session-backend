export interface SessionVector {
  id: string;
  session_id: string;
  embedding: number[] | null;
  vector_status: 'pending' | 'processing' | 'completed' | 'failed';
}
