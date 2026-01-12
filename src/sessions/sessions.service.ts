import { Injectable } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';
import { AudioService } from '../audio/audio.service';
import { TranscriptionService } from '../openai/transcription.service';
import { SummarizationService } from '../openai/summarization.service';
import { EmbeddingService } from '../openai/embedding.service';
import { CreateSessionDto } from './dto/create-session.dto';
import { UploadSessionResponseDto } from './dto/upload-session-response.dto';
import { SessionResponseDto } from './dto/session-response.dto';
import { Session } from './entities/session.entity';
import { SpeakerSegment } from './entities/speaker-segment.entity';

@Injectable()
export class SessionsService {
  constructor(
    private readonly supabaseService: SupabaseService,
    private readonly audioService: AudioService,
    private readonly transcriptionService: TranscriptionService,
    private readonly summarizationService: SummarizationService,
    private readonly embeddingService: EmbeddingService,
  ) {}

  async createSession(file: Express.Multer.File): Promise<UploadSessionResponseDto> {
    try {
      // 1. Upload audio file to Supabase Storage
      const audioFileUrl = await this.audioService.uploadAudioFile(file);

      // 2. Create session record
      const sessionData: Partial<Session> = {
        filename: file.filename || `audio-${Date.now()}`,
        original_filename: file.originalname,
        audio_file_url: audioFileUrl,
        audio_file_type: file.mimetype,
        status: 'pending',
      };

      const session = await this.supabaseService.createSession(sessionData);

      // 3. Start processing asynchronously (for MVP, we'll process synchronously)
      // In production, this would be a background job
      this.processSession(session.id).catch((error) => {
        console.error(`Failed to process session ${session.id}:`, error);
        this.supabaseService.updateSession(session.id, { status: 'failed' });
      });

      return {
        id: session.id,
        status: 'pending',
        message: 'Session created and processing started',
      };
    } catch (error) {
      throw new Error(`Failed to create session: ${error.message}`);
    }
  }

  async processSession(sessionId: string): Promise<void> {
    try {
      // Update status to transcribing
      await this.supabaseService.updateSession(sessionId, { status: 'transcribing' });

      // 1. Transcribe audio
      const session = await this.supabaseService.getSession(sessionId);
      if (!session) {
        throw new Error('Session not found');
      }

      const { transcript, speakers } = await this.transcriptionService.transcribeWithDiarization(
        session.audio_file_url,
      );

      // Create or update session details
      const existingDetails = await this.supabaseService.getSessionDetails(sessionId);
      if (existingDetails) {
        await this.supabaseService.updateSessionDetails(sessionId, {
          transcript,
          speakers: speakers as any,
          speaker_count: speakers.length > 0 ? new Set(speakers.map((s) => s.speaker)).size : 2,
        });
      } else {
        await this.supabaseService.createSessionDetails(sessionId, {
          transcript,
          speakers: speakers as any,
          speaker_count: speakers.length > 0 ? new Set(speakers.map((s) => s.speaker)).size : 2,
        });
      }

      // 2. Generate summary
      await this.supabaseService.updateSession(sessionId, { status: 'summarizing' });
      let summary: string;
      try {
        summary = await this.summarizationService.generateSummary(transcript);
        await this.supabaseService.updateSessionDetails(sessionId, { summary });
      } catch (error) {
        console.error(`Summary generation failed for session ${sessionId}:`, error);
        // Continue without summary (partial success)
      }

      // 3. Generate embedding
      await this.supabaseService.updateSession(sessionId, { status: 'vectorizing' });

      // Create vector record if it doesn't exist
      let vectorRecord = await this.supabaseService.getSessionVector(sessionId);
      if (!vectorRecord) {
        await this.supabaseService.createSessionVector(sessionId, {
          vector_status: 'processing',
        });
      } else {
        await this.supabaseService.updateSessionVector(sessionId, {
          vector_status: 'processing',
        });
      }

      try {
        const embedding = await this.embeddingService.generateEmbedding(transcript);
        await this.supabaseService.updateSessionVector(sessionId, {
          embedding,
          vector_status: 'completed',
        });
      } catch (error) {
        console.error(`Embedding generation failed for session ${sessionId}:`, error);
        await this.supabaseService.updateSessionVector(sessionId, {
          vector_status: 'failed',
        });
        // Continue without embedding (partial success)
      }

      // 4. Mark as completed
      await this.supabaseService.updateSession(sessionId, { status: 'completed' });
    } catch (error) {
      await this.supabaseService.updateSession(sessionId, { status: 'failed' });
      throw error;
    }
  }

  async getSession(id: string): Promise<SessionResponseDto> {
    const sessionWithDetails = await this.supabaseService.getSessionWithDetails(id);
    if (!sessionWithDetails) {
      throw new Error('Session not found');
    }

    const response: SessionResponseDto = {
      id: sessionWithDetails.id,
      therapist_id: sessionWithDetails.therapist_id,
      filename: sessionWithDetails.filename,
      original_filename: sessionWithDetails.original_filename,
      audio_file_url: sessionWithDetails.audio_file_url,
      audio_file_type: sessionWithDetails.audio_file_type,
      status: sessionWithDetails.status,
      upload_timestamp: sessionWithDetails.upload_timestamp,
      transcript: sessionWithDetails.details?.transcript || null,
      summary: sessionWithDetails.details?.summary || null,
      speakers: (sessionWithDetails.details?.speakers as SpeakerSegment[]) || null,
      speaker_count: sessionWithDetails.details?.speaker_count || 0,
      vector_status: sessionWithDetails.vector?.vector_status || 'pending',
      embedding: sessionWithDetails.vector?.embedding || null,
    };

    return response;
  }

  async getAllSessions(): Promise<SessionResponseDto[]> {
    const sessions = await this.supabaseService.getAllSessions();
    const responses: SessionResponseDto[] = [];

    for (const session of sessions) {
      const details = await this.supabaseService.getSessionDetails(session.id);
      const vector = await this.supabaseService.getSessionVector(session.id);

      responses.push({
        id: session.id,
        therapist_id: session.therapist_id,
        filename: session.filename,
        original_filename: session.original_filename,
        audio_file_url: session.audio_file_url,
        audio_file_type: session.audio_file_type,
        status: session.status,
        upload_timestamp: session.upload_timestamp,
        transcript: details?.transcript || null,
        summary: details?.summary || null,
        speakers: (details?.speakers as SpeakerSegment[]) || null,
        speaker_count: details?.speaker_count || 0,
        vector_status: vector?.vector_status || 'pending',
        embedding: vector?.embedding || null,
      });
    }

    return responses;
  }
}
