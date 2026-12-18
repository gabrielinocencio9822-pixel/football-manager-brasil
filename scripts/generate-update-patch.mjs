import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

const root = process.cwd();
const distDir = path.join(root, 'dist');
const outDir = path.join(root, 'release', 'updates');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));

function parseArgs(argv) {
  const args = {};
  for (const item of argv) {
    if (item.startsWith('--')) {
      const [k, ...rest] = item.slice(2).split('=');
      args[k] = rest.length > 0 ? rest.join('=') : true;
    }
  }
  return args;
}

// Pure-Node standard ZIP builder (Deflate method 8) compatible with extractZipSafely & Windows Explorer
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function buildZipBuffer(entries) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.relPath.replace(/\\/g, '/'), 'utf8');
    const rawBuf = entry.data;
    const compressedBuf = zlib.deflateRawSync(rawBuf, { level: 9 });
    const useDeflate = compressedBuf.length < rawBuf.length;
    const payload = useDeflate ? compressedBuf : rawBuf;
    const method = useDeflate ? 8 : 0;
    const crc = crc32(rawBuf);

    const lfh = Buffer.alloc(30);
    lfh.writeUInt32LE(0x04034b50, 0);
    lfh.writeUInt16LE(20, 4);
    lfh.writeUInt16LE(0x0800, 6); // UTF-8 filename flag
    lfh.writeUInt16LE(method, 8);
    lfh.writeUInt16LE(0, 10);
    lfh.writeUInt16LE(0, 12);
    lfh.writeUInt32LE(crc, 14);
    lfh.writeUInt32LE(payload.length, 18);
    lfh.writeUInt32LE(rawBuf.length, 22);
    lfh.writeUInt16LE(nameBuf.length, 26);
    lfh.writeUInt16LE(0, 28);

    localParts.push(lfh, nameBuf, payload);

    const cdh = Buffer.alloc(46);
    cdh.writeUInt32LE(0x02014b50, 0);
    cdh.writeUInt16LE(20, 4);
    cdh.writeUInt16LE(20, 6);
    cdh.writeUInt16LE(0x0800, 8);
    cdh.writeUInt16LE(method, 10);
    cdh.writeUInt16LE(0, 12);
    cdh.writeUInt16LE(0, 14);
    cdh.writeUInt32LE(crc, 16);
    cdh.writeUInt32LE(payload.length, 20);
    cdh.writeUInt32LE(rawBuf.length, 24);
    cdh.writeUInt16LE(nameBuf.length, 28);
    cdh.writeUInt16LE(0, 30);
    cdh.writeUInt16LE(0, 32);
    cdh.writeUInt16LE(0, 34);
    cdh.writeUInt16LE(0, 36);
    cdh.writeUInt32LE(0, 38);
    cdh.writeUInt32LE(offset, 42);

    centralParts.push(cdh, nameBuf);
    offset += lfh.length + nameBuf.length + payload.length;
  }

  const centralDirBuf = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralDirBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralDirBuf, eocd]);
}

const args = parseArgs(process.argv.slice(2));

if (args.keygen) {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519', {
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'update-private-key.pem'), privateKey, 'utf8');
  fs.writeFileSync(path.join(outDir, 'update-public-key.pem'), publicKey, 'utf8');
  console.log('Chaves Ed25519 geradas em release/updates/:');
  console.log('- update-private-key.pem (NUNCA envie ao cliente — guarde apenas com você)');
  console.log('- update-public-key.pem (cole o conteúdo em electron/update-config.json -> publicKeyPem)');
  process.exit(0);
}

if (!fs.existsSync(distDir)) {
  console.error('Erro: pasta dist/ não encontrada. Execute "npm run build:offline" primeiro.');
  process.exit(1);
}

const configPath = path.join(root, 'electron', 'update-config.json');
let updateConfig = {};
if (fs.existsSync(configPath)) {
  try {
    updateConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  } catch {
    updateConfig = {};
  }
}

const version = String(args.version || pkg.version || '1.0.0').trim();
const tag = String(args.tag || `v${version}`).trim();
const githubOwner = String(args['github-owner'] || updateConfig.githubOwner || '').trim();
const githubRepo = String(args['github-repo'] || updateConfig.githubRepo || '').trim();

let baseUrl = '';
if (typeof args['base-url'] === 'string' && args['base-url'].trim()) {
  baseUrl = args['base-url'].trim().replace(/\/+$/, '');
} else if (githubOwner && githubRepo) {
  baseUrl = `https://github.com/${encodeURIComponent(githubOwner)}/${encodeURIComponent(githubRepo)}/releases/download/${encodeURIComponent(tag)}`;
} else {
  console.error(
    'Erro: informe seu repositório GitHub antes de gerar o pacote de produção.\n' +
      'Opções:\n' +
      '  1) Preencha "githubOwner" e "githubRepo" em electron/update-config.json\n' +
      '  2) Ou passe via comando: --github-owner=SEU_USUARIO --github-repo=SEU_REPOSITORIO\n' +
      '  3) Para testes locais: --base-url=http://127.0.0.1:4178'
  );
  process.exit(1);
}

const includeAllAssets = Boolean(args.full);
const title = String(args.title || `Atualização ${version} — Football Manager Brasil`);
const notesRaw =
  typeof args.notes === 'string' && args.notes.trim()
    ? args.notes.split('|').map((s) => s.trim()).filter(Boolean)
    : [
        'Melhorias gerais de jogabilidade, estabilidade e correções de temporada.',
        'Atualização leve aplicada preservando carreiras, clubes criados e ajustes.',
      ];

const entries = [];
function collectDist(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    const rel = path.relative(distDir, full).replace(/\\/g, '/');
    // Differential optimization: omit heavy static media unless --full is requested
    if (!includeAllAssets && (rel === 'crests' || rel === 'assets/aistudio')) {
      continue;
    }
    if (e.isDirectory()) {
      collectDist(full);
    } else if (e.isFile()) {
      entries.push({ relPath: rel, data: fs.readFileSync(full) });
    }
  }
}
collectDist(distDir);

if (!entries.some((e) => e.relPath === 'index.html')) {
  console.error('Erro: dist/index.html não encontrado para gerar patch.');
  process.exit(1);
}

fs.mkdirSync(outDir, { recursive: true });
const zipFileName = `fmb-patch-${version}.zip`;
const zipPath = path.join(outDir, zipFileName);
const zipBuffer = buildZipBuffer(entries);
fs.writeFileSync(zipPath, zipBuffer);

const sha256 = crypto.createHash('sha256').update(zipBuffer).digest('hex');
const downloadUrl = `${baseUrl}/${zipFileName}`;

const manifest = {
  version,
  releaseDate: new Date().toISOString().slice(0, 10),
  channel: 'stable',
  title,
  notes: notesRaw,
  updateType: 'patch',
  downloadUrl,
  sha256,
  size: zipBuffer.length,
};

if (typeof args['private-key'] === 'string' && fs.existsSync(args['private-key'])) {
  const privPem = fs.readFileSync(args['private-key'], 'utf8');
  const payload = `${manifest.version}|${manifest.updateType}|${manifest.sha256.toLowerCase()}|${manifest.downloadUrl}`;
  manifest.signature = crypto.sign(null, Buffer.from(payload, 'utf8'), privPem).toString('base64');
}

const manifestPath = path.join(outDir, 'manifest.json');
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');

console.log('=== Pacote de Atualização Gerado com Sucesso ===');
console.log(`- Versão: v${version} (tag ${tag})`);
console.log(`- Arquivos no patch: ${entries.length} (${includeAllAssets ? 'completo' : 'patch leve sem escudos inalterados'})`);
console.log(`- Arquivo ZIP: release/updates/${zipFileName} (${(zipBuffer.length / 1024).toFixed(1)} KB)`);
console.log(`- Manifesto:   release/updates/manifest.json`);
console.log(`- SHA-256:     ${sha256}`);
console.log(`- URL de download: ${downloadUrl}`);
if (githubOwner && githubRepo) {
  console.log(
    `- Manifesto GitHub Latest: https://github.com/${githubOwner}/${githubRepo}/releases/latest/download/manifest.json`
  );
}

