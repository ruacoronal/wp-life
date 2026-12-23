// v4 Worker sarmalayıcısı. Statik import önce çalıştığı için ayrım, WhatsApp kodundan önce kurulur.
import './izole-cekirdek.js';

await import(new URL(import.meta.url).searchParams.get('s'));
