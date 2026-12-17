// Static files for the Netlify or Render deploy: everything Vercel served (minus .vercelignore), without the server code. → dist/
import { cpSync, rmSync, readdirSync, readFileSync } from 'node:fs';
const ignore = readFileSync('.vercelignore', 'utf8').split('\n').map((s) => s.trim()).filter(Boolean);
const skip = new Set(['node_modules', 'api', 'lib', 'scripts', 'tests', 'netlify', 'dist', 'package.json', 'package-lock.json', 'netlify.toml', 'vercel.json', 'server.mjs', 'render.yaml', '.netlify', '.gitignore', '.vercelignore', '.claude']);
const bad = (n) => skip.has(n) || ignore.some((p) => (p.endsWith('*') ? n.startsWith(p.slice(0, -1)) : n === p || p.startsWith(n + '/') && false));
rmSync('dist', { recursive: true, force: true });
for (const n of readdirSync('.')) if (!bad(n)) cpSync(n, 'dist/' + n, { recursive: true, filter: (src) => !/research[\\/]\.cache/.test(src) });
console.log('dist:', readdirSync('dist').join(' '));
