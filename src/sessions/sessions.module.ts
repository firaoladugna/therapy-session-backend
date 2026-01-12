import { Module } from '@nestjs/common';
import { SessionsController } from './sessions.controller';
import { SessionsService } from './sessions.service';
import { SupabaseModule } from '../supabase/supabase.module';
import { AudioModule } from '../audio/audio.module';
import { OpenAIModule } from '../openai/openai.module';

@Module({
  imports: [SupabaseModule, AudioModule, OpenAIModule],
  controllers: [SessionsController],
  providers: [SessionsService],
})
export class SessionsModule {}
