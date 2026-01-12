import { Injectable, OnModuleInit } from '@nestjs/common';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { Session } from '../sessions/entities/session.entity';
import { SessionDetails } from '../sessions/entities/session-details.entity';
import { SessionVector } from '../sessions/entities/session-vector.entity';

@Injectable()
export class SupabaseService implements OnModuleInit {
  private supabase: SupabaseClient;
  private supabaseStorage: any;

  constructor() {
    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_KEY;

    if (!supabaseUrl || !supabaseKey) {
      throw new Error('Missing Supabase environment variables');
    }

    this.supabase = createClient(supabaseUrl, supabaseKey);
  }

  async onModuleInit() {
    // Test connection
    const { data, error } = await this.supabase.from('sessions').select('id').limit(1);
    if (error && error.code !== 'PGRST116') {
      // PGRST116 is "relation does not exist" which is OK if tables aren't created yet
      console.warn('Supabase connection warning:', error.message);
    }
  }

  // Session operations
  async createSession(data: Partial<Session>): Promise<Session> {
    const { data: session, error } = await this.supabase
      .from('sessions')
      .insert(data)
      .select()
      .single();

    if (error) throw new Error(`Failed to create session: ${error.message}`);
    return session;
  }

  async updateSession(id: string, data: Partial<Session>): Promise<Session> {
    const { data: session, error } = await this.supabase
      .from('sessions')
      .update(data)
      .eq('id', id)
      .select()
      .single();

    if (error) throw new Error(`Failed to update session: ${error.message}`);
    return session;
  }

  async getSession(id: string): Promise<Session | null> {
    const { data, error } = await this.supabase
      .from('sessions')
      .select('*')
      .eq('id', id)
      .single();

    if (error && error.code !== 'PGRST116') {
      if (error.code === 'PGRST116') return null;
      throw new Error(`Failed to get session: ${error.message}`);
    }
    return data;
  }

  async getAllSessions(): Promise<Session[]> {
    const { data, error } = await this.supabase
      .from('sessions')
      .select('*')
      .order('upload_timestamp', { ascending: false });

    if (error) throw new Error(`Failed to get sessions: ${error.message}`);
    return data || [];
  }

  // Session details operations
  async createSessionDetails(
    sessionId: string,
    data: Partial<SessionDetails>,
  ): Promise<SessionDetails> {
    const { data: details, error } = await this.supabase
      .from('session_details')
      .insert({ session_id: sessionId, ...data })
      .select()
      .single();

    if (error) throw new Error(`Failed to create session details: ${error.message}`);
    return details;
  }

  async updateSessionDetails(
    sessionId: string,
    data: Partial<SessionDetails>,
  ): Promise<SessionDetails> {
    const { data: details, error } = await this.supabase
      .from('session_details')
      .update(data)
      .eq('session_id', sessionId)
      .select()
      .single();

    if (error) throw new Error(`Failed to update session details: ${error.message}`);
    return details;
  }

  async getSessionDetails(sessionId: string): Promise<SessionDetails | null> {
    const { data, error } = await this.supabase
      .from('session_details')
      .select('*')
      .eq('session_id', sessionId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw new Error(`Failed to get session details: ${error.message}`);
    }
    return data;
  }

  // Session vector operations
  async createSessionVector(
    sessionId: string,
    data: Partial<SessionVector>,
  ): Promise<SessionVector> {
    const { data: vector, error } = await this.supabase
      .from('session_vectors')
      .insert({ session_id: sessionId, ...data })
      .select()
      .single();

    if (error) throw new Error(`Failed to create session vector: ${error.message}`);
    return vector;
  }

  async updateSessionVector(
    sessionId: string,
    data: Partial<SessionVector>,
  ): Promise<SessionVector> {
    // Supabase PostgREST handles vector conversion automatically from arrays
    const { data: vector, error } = await this.supabase
      .from('session_vectors')
      .update(data)
      .eq('session_id', sessionId)
      .select()
      .single();

    if (error) throw new Error(`Failed to update session vector: ${error.message}`);
    return vector;
  }

  async getSessionVector(sessionId: string): Promise<SessionVector | null> {
    const { data, error } = await this.supabase
      .from('session_vectors')
      .select('*')
      .eq('session_id', sessionId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw new Error(`Failed to get session vector: ${error.message}`);
    }
    return data;
  }

  // Combined query for API responses
  async getSessionWithDetails(id: string): Promise<any> {
    const session = await this.getSession(id);
    if (!session) return null;

    const details = await this.getSessionDetails(id);
    const vector = await this.getSessionVector(id);

    return {
      ...session,
      details,
      vector,
    };
  }

  // File storage operations
  async uploadFile(
    bucket: string,
    path: string,
    file: Buffer,
    contentType: string,
  ): Promise<string> {
    const { data, error } = await this.supabase.storage
      .from(bucket)
      .upload(path, file, {
        contentType,
        upsert: false,
      });

    if (error) throw new Error(`Failed to upload file: ${error.message}`);

    const {
      data: { publicUrl },
    } = this.supabase.storage.from(bucket).getPublicUrl(path);

    return publicUrl;
  }

  getClient(): SupabaseClient {
    return this.supabase;
  }
}
