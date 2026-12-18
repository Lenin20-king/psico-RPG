import { PayloadTooLargeException } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';

export function getMaxStorageBytes(): number {
  const gb = Number(process.env.MAX_STORAGE_GB || 3);
  return Math.max(0.1, isNaN(gb) ? 3 : gb) * 1024 * 1024 * 1024;
}

export function getUploadsUsedBytes(dirPath?: string): number {
  const dir = dirPath || process.env.UPLOADS_DIR || './uploads';
  if (!fs.existsSync(dir)) return 0;
  let total = 0;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isFile()) {
      try {
        total += fs.statSync(full).size;
      } catch {
        // ignore race
      }
    }
  }
  return total;
}

export function enforceStorageQuota(uploadedFile?: Express.Multer.File) {
  if (!uploadedFile) return;
  const maxBytes = getMaxStorageBytes();
  const usedBytes = getUploadsUsedBytes();
  if (usedBytes > maxBytes) {
    try {
      if (uploadedFile.path && fs.existsSync(uploadedFile.path)) {
        fs.unlinkSync(uploadedFile.path);
      }
    } catch {
      // ignore
    }
    const maxGb = Number(process.env.MAX_STORAGE_GB || 3);
    throw new PayloadTooLargeException({
      code: 'STORAGE_LIMIT_REACHED',
      message: `Por el momento se alcanzó el límite de espacio disponible (${maxGb} GB).`,
    });
  }
}

export function getStorageQuotaInfo() {
  const maxBytes = getMaxStorageBytes();
  const usedBytes = getUploadsUsedBytes();
  return {
    usedBytes,
    maxBytes,
    usedMb: Number((usedBytes / (1024 * 1024)).toFixed(2)),
    maxGb: Number(process.env.MAX_STORAGE_GB || 3),
    usedPct: Math.min(100, Number(((usedBytes / maxBytes) * 100).toFixed(2))),
  };
}
