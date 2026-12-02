import { Controller, Get } from '@nestjs/common';
import { Public } from '../common/decorators/public.decorator';
import { VERSION } from '../common/version';

/**
 * GET /api: a friendly front door. Without it, opening the API's base URL in a browser
 * says "not found", which looks like the service is down when it is not.
 */
@Controller()
export class MetaController {
  @Public()
  @Get()
  index() {
    return {
      name: 'Upskill API',
      version: VERSION,
      status: 'running',
      health: '/api/health',
      signIn: 'POST /api/auth/login',
      note: 'Every other route needs a bearer token. See docs/API.md in the repository.',
    };
  }
}
