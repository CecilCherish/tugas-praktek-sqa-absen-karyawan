import * as dotenv from 'dotenv';
import * as path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

function normalizeOrigin(rawUrl: string | undefined): string {
  const value = rawUrl?.trim() || 'https://magang.dikahadir.com';
  return value.replace(/\/absen\/login\/?$/, '').replace(/\/+$/, '');
}

const baseOrigin = normalizeOrigin(process.env.BASE_URL);

export const config = {
  baseURL: `${baseOrigin}/absen/login`,
  baseOrigin,
  pkwt: {
    email: process.env.PKWT_EMAIL || '',
    password: process.env.PKWT_PASSWORD || '',
  },
  mitra: {
    email: process.env.MITRA_EMAIL || '',
    password: process.env.MITRA_PASSWORD || '',
  },
};
