import { QueryFailedError } from 'typeorm';

/** Raised by repositories when a unique name constraint is violated. */
export class DuplicateNameError extends Error {}

const UNIQUE_VIOLATIONS = [2601, 2627];
const FOREIGN_KEY_VIOLATION = 547;

function sqlNumber(e: unknown): number | undefined {
  return e instanceof QueryFailedError
    ? (e as { driverError?: { number?: number } }).driverError?.number
    : undefined;
}

export const isUniqueViolation = (e: unknown) => UNIQUE_VIOLATIONS.includes(sqlNumber(e) ?? -1);
export const isForeignKeyViolation = (e: unknown) => sqlNumber(e) === FOREIGN_KEY_VIOLATION;
