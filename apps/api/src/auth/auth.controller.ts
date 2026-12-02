import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { LoginRequest, LoginResponse, loginRequestSchema, Coach } from '@upskill/contracts';
import { CurrentPrincipal } from '../common/decorators/current-principal.decorator';
import { Public } from '../common/decorators/public.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { Principal } from '../common/types/principal';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post('login')
  @HttpCode(200)
  login(
    @Body(new ZodValidationPipe(loginRequestSchema)) body: LoginRequest,
  ): Promise<LoginResponse> {
    return this.auth.login(body);
  }

  @Get('me')
  me(@CurrentPrincipal() principal: Principal): Coach {
    return this.auth.me(principal);
  }
}
