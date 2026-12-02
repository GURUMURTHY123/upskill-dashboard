import type { Request } from 'express';

/** Who is making the request. Rebuilt from the database on every call, never trusted from the token alone. */
export interface Principal {
  coachId: string;
  coachName: string;
  email: string;
  centerId: string;
  centerName: string;
  centerTimezone: string;
}

export type AuthedRequest = Request & { principal: Principal };
