import { Types } from 'mongoose';

const OBJECT_ID_HEX_RE = /^[a-fA-F0-9]{24}$/;

export function toObjectId(id: string | null | undefined): Types.ObjectId | null {
  if (!id || !OBJECT_ID_HEX_RE.test(id)) return null;
  return new Types.ObjectId(id);
}

export function idString(value: unknown): string {
  return String(value);
}

export function optionalIdString(value: unknown): string | null {
  return value === null || value === undefined ? null : String(value);
}

export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
