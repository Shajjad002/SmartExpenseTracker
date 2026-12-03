import { createHash, randomBytes } from 'crypto';

/** High-entropy opaque token (refresh / email / reset). Only its hash is stored. */
export const generateToken = (bytes = 48): string => randomBytes(bytes).toString('base64url');
export const hashToken = (token: string): string =>
  createHash('sha256').update(token).digest('hex');
export const normalizeEmail = (email: string): string => email.trim().toLowerCase();
