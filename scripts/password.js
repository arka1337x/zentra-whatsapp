// npm run password            -> buat / ganti password dashboard
// npm run password -- --reset -> hapus (kembali ke DASHBOARD_PASSWORD / ADMIN_API_TOKEN)
import readline from 'node:readline';
import { Writable } from 'node:stream';
import { loadEnv } from '../src/config/env.js';
import { openDb } from '../src/database/db.js';
import { createRepos } from '../src/database/repositories/index.js';
import { setPassword, clearPassword, MIN_LENGTH } from '../src/dashboard/password.js';

const env = loadEnv();
const db = openDb(env.DB_PATH);
const { settings } = createRepos(db);

if (process.argv.includes('--reset')) {
  clearPassword(settings);
  console.log('Password tersimpan dihapus.');
} else {
  const muted = new Writable({ write: (_c, _e, cb) => cb() });
  const rl = readline.createInterface({ input: process.stdin, output: muted, terminal: !!process.stdin.isTTY });
  const lines = rl[Symbol.asyncIterator]();
  const ask = async (q) => {
    process.stdout.write(q);
    const { value = '' } = await lines.next();
    process.stdout.write('\n');
    return value;
  };
  const a = await ask(`Password baru (min. ${MIN_LENGTH} karakter): `);
  const b = await ask('Ulangi password: ');
  rl.close();
  if (a.length < MIN_LENGTH || a.length > 128 || a !== b) {
    console.error('Gagal: terlalu pendek/panjang atau tidak sama.');
    process.exitCode = 1;
  } else {
    setPassword(settings, a);
    console.log('Password dashboard tersimpan.');
  }
}
db.close();
