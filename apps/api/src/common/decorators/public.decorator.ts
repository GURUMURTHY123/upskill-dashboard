import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC = 'isPublic';
/** Opt a route out of authentication (login, health). Everything else requires a token. */
export const Public = () => SetMetadata(IS_PUBLIC, true);
