import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';
import { SupabaseService } from './supabase/supabase.service';

@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    private readonly supabaseService: SupabaseService,
  ) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('health')
  async healthCheck() {
    try {
      // Test Supabase connection
      const { data, error } = await this.supabaseService
        .getClient()
        .from('sessions')
        .select('id')
        .limit(1);

      if (error && error.code !== 'PGRST116') {
        // PGRST116 means table doesn't exist, which is OK if schema isn't created yet
        return {
          status: 'error',
          message: 'Supabase connection failed',
          error: error.message,
        };
      }

      return {
        status: 'ok',
        message: 'Backend is running and connected to Supabase',
        supabase: {
          connected: true,
          tablesExist: error?.code !== 'PGRST116',
        },
      };
    } catch (error) {
      return {
        status: 'error',
        message: 'Health check failed',
        error: error.message,
      };
    }
  }
}
