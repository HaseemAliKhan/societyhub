import fs from 'fs';

const url = (process.argv[2] || '').trim().replace(/\/+$/, '');
if (!/^https:\/\/[a-z0-9.-]+$/i.test(url)) {
  console.error('Usage: node scripts/set-tunnel.mjs https://your-tunnel.trycloudflare.com');
  process.exit(1);
}

const file = new URL('../client/vercel.json', import.meta.url);
const config = JSON.parse(fs.readFileSync(file, 'utf8'));
config.rewrites[0].destination = `${url}/api/:path*`;
fs.writeFileSync(file, JSON.stringify(config, null, 2) + '\n');

console.log(`API requests will now be forwarded to ${url}`);
console.log('Next: git add . && git commit -m "chore: update tunnel URL" && git push origin main');