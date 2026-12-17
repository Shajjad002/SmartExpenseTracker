import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { mkdir, readFile, rm, writeFile } from 'fs/promises';
import { join, resolve } from 'path';

const MAX_BYTES = 5 * 1024 * 1024;
const UUID_FILE = /^[a-f\d-]{36}\.(pdf|jpg|png|webp)$/i;
export interface ReceiptUploadFile {
  buffer: Buffer;
  size: number;
  originalname: string;
}

@Injectable()
export class ReceiptStorageService {
  private readonly root: string;
  constructor(config: ConfigService) {
    this.root = resolve(config.get<string>('attachmentStorageDir') ?? 'data/private-attachments');
  }

  async save(file: ReceiptUploadFile) {
    if (!file?.buffer?.length || file.size > MAX_BYTES)
      throw new BadRequestException('Receipt must be a file no larger than 5 MB.');
    const kind = this.detect(file.buffer);
    if (!kind)
      throw new BadRequestException('Receipt must be a valid PDF, JPEG, PNG, or WebP file.');
    const storageKey = `${randomUUID()}.${kind.extension}`;
    await mkdir(this.root, { recursive: true, mode: 0o700 });
    await writeFile(join(this.root, storageKey), file.buffer, { flag: 'wx', mode: 0o600 });
    return {
      storageKey,
      contentType: kind.contentType,
      fileName: this.safeName(file.originalname, kind.extension),
    };
  }

  async read(storageKey: string, contentType: string, fileName: string) {
    if (!UUID_FILE.test(storageKey)) throw new NotFoundException('Receipt not found.');
    try {
      return { buffer: await readFile(join(this.root, storageKey)), contentType, fileName };
    } catch {
      throw new NotFoundException('Receipt file is unavailable.');
    }
  }

  async remove(storageKey: string | null | undefined) {
    if (!storageKey || !UUID_FILE.test(storageKey)) return;
    await rm(join(this.root, storageKey), { force: true });
  }

  private detect(b: Buffer): { extension: string; contentType: string } | null {
    if (b.subarray(0, 5).toString() === '%PDF-')
      return { extension: 'pdf', contentType: 'application/pdf' };
    if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff)
      return { extension: 'jpg', contentType: 'image/jpeg' };
    if (b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])))
      return { extension: 'png', contentType: 'image/png' };
    if (
      b.length >= 12 &&
      b.subarray(0, 4).toString() === 'RIFF' &&
      b.subarray(8, 12).toString() === 'WEBP'
    )
      return { extension: 'webp', contentType: 'image/webp' };
    return null;
  }

  private safeName(input: string, extension: string) {
    const base = input
      .replace(/[\\/\r\n\0]/g, '_')
      .replace(/[^\p{L}\p{N}._ -]/gu, '')
      .trim()
      .slice(0, 120);
    return `${base.replace(/\.[^.]*$/, '') || 'receipt'}.${extension}`;
  }
}
