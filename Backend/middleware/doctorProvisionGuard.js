import fs from 'node:fs/promises';
import jwt from 'jsonwebtoken';
import { AppError } from '../utils/AppError.js';

async function cleanupUploadedFile(file) {
  if (file?.path) {
    await fs.unlink(file.path).catch(() => {});
  }
}

export async function doctorProvisionGuard(req, _res, next) {
  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer\s+(\S+)$/i);

  if (match && process.env.JWT_SECRET) {
    try {
      const decoded = jwt.verify(match[1], process.env.JWT_SECRET);
      if (decoded?.role === 'admin') {
        req.user = { id: String(decoded.id), role: 'admin' };
        return next();
      }
    } catch {
      // Fall through to provisioning key check
    }
  }

  const expectedKey = process.env.DOCTOR_PROVISIONING_KEY;
  const suppliedKey =
    req.headers['x-doctor-provisioning-key'] || req.body?.provisioningKey;

  if (expectedKey && suppliedKey && suppliedKey === expectedKey) {
    return next();
  }

  await cleanupUploadedFile(req.file);
  return next(
    new AppError(
      'Forbidden: admin authentication or a valid doctor provisioning key is required.',
      403,
    ),
  );
}
