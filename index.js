// File utama untuk panel hosting (Bot-Hosting / Pterodactyl).
// Panel memberi port lewat SERVER_PORT, jadi tidak perlu diisi manual.
if (process.env.SERVER_PORT) {
  process.env.PORT = process.env.SERVER_PORT;
  process.env.HOST = '0.0.0.0';
}
await import('./src/app.js');
