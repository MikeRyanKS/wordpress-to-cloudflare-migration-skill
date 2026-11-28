/**
 * URL parity against a LIVE origin.
 *
 * `urlcheck` proves the 523 addresses exist in dist/. That is the gate, and it
 * runs before every deploy. It cannot prove the live site answers them, which
 * is the question the moment the nameservers move — routing, redirect rules,
 * trailing slashes and the Worker's own handlers all sit between dist/ and a
 * visitor.
 *
 *   node scripts/livecheck.mjs [baseUrl] [--out file.json] [--concurrency N]
 *                                [--ip 1.2.3.4]
 *
 * `--ip` pins the connection to one address while still sending the real
 * hostname and SNI, the way `curl --resolve` does. That is what makes this
 * usable during a cutover: for hours after a nameserver change your own
 * resolver may still be answering with the OLD origin, so an unpinned run
 * cheerfully reports that the site it is replacing works perfectly.
 *
 * Run it against the OLD site before cutover and the NEW site after, then
 * diff the two files: anything that changes is something the migration moved.
 *
 * A redirect is not a pass. The contract is that the address still answers,
 * and an address that 301s somewhere else has moved even if the destination
 * works — so those are reported separately rather than quietly counted as OK.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');

const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? fallback : args[i + 1];
};
const base = (args.find((a) => !a.startsWith('--') && !args[args.indexOf(a) - 1]?.startsWith('--')) ?? '')
  .replace(/\/$/, '');
if (!base) {
  console.error('Usage: node scripts/livecheck.mjs https://example.com [--out f.json] [--ip 1.2.3.4]');
  process.exit(1);
}
const outFile = flag('out', null);
const pinIp = flag('ip', null);
const concurrency = Number(flag('concurrency', 5));
const timeoutMs = Number(flag('timeout', 20000));

const paths = (await readFile(join(root, 'docs/wordpress-urls.txt'), 'utf8'))
  .split('\n')
  .map((l) => l.trim())
  .filter((l) => l && !l.startsWith('#'))
  .map((u) => (u.startsWith('http') ? new URL(u).pathname + new URL(u).search : u));

console.log(
  `Checking ${paths.length} URLs against ${base}` +
  (pinIp ? ` pinned to ${pinIp}` : '') +
  ` (concurrency ${concurrency})\n`
);

const host = new URL(base).hostname;
const port = new URL(base).protocol === 'https:' ? 443 : 80;

/**
 * One request, no redirect following, with a hard timeout.
 *
 * With --ip this shells out to curl, because Node's fetch has no way to pin
 * the address without also breaking SNI.
 */
async function probe(path) {
  const url = base + path;

  if (pinIp) {
    const { execFile } = await import('node:child_process');
    return new Promise((done) => {
      execFile(
        'curl',
        ['-s', '-o', '/dev/null', '--max-time', String(timeoutMs / 1000),
         '--resolve', `${host}:${port}:${pinIp}`,
         '-w', '%{http_code} %{redirect_url}', url],
        (err, stdout) => {
          const [code, location] = String(stdout).trim().split(' ');
          const status = Number(code) || 0;
          done({
            path,
            status,
            location: location || null,
            ...(status === 0 ? { error: err?.message ?? 'connection failed' } : {}),
          });
        }
      );
    });
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    let res = await fetch(url, { method: 'HEAD', redirect: 'manual', signal: controller.signal });
    // Some origins refuse HEAD. Fall back rather than record a false failure.
    if (res.status === 405 || res.status === 501) {
      res = await fetch(url, { method: 'GET', redirect: 'manual', signal: controller.signal });
    }
    return { path, status: res.status, location: res.headers.get('location') ?? null };
  } catch (error) {
    return { path, status: 0, error: error.name === 'AbortError' ? 'timeout' : error.message };
  } finally {
    clearTimeout(timer);
  }
}

const results = [];
let next = 0;
let done = 0;
await Promise.all(
  Array.from({ length: concurrency }, async () => {
    while (next < paths.length) {
      const path = paths[next++];
      results.push(await probe(path));
      done++;
      if (done % 50 === 0) process.stdout.write(`  ${done}/${paths.length}\n`);
    }
  })
);

results.sort((a, b) => a.path.localeCompare(b.path));

const ok = results.filter((r) => r.status === 200);
const redirected = results.filter((r) => r.status >= 300 && r.status < 400);
const broken = results.filter((r) => r.status === 0 || r.status >= 400);

console.log(`\n  200            ${ok.length}`);
console.log(`  3xx moved      ${redirected.length}`);
console.log(`  4xx/5xx/error  ${broken.length}\n`);

for (const r of redirected.slice(0, 25)) console.log(`  ${r.status}  ${r.path}  ->  ${r.location}`);
if (redirected.length > 25) console.log(`  … and ${redirected.length - 25} more`);
for (const r of broken.slice(0, 25)) console.log(`  ${r.status || r.error}  ${r.path}`);
if (broken.length > 25) console.log(`  … and ${broken.length - 25} more`);

if (outFile) {
  await writeFile(outFile, JSON.stringify({ base, checkedAt: new Date().toISOString(), results }, null, 2));
  console.log(`\nWritten to ${outFile}`);
}

process.exit(broken.length === 0 ? 0 : 1);
