import fs from 'fs';
import path from 'path';

const root = process.cwd();
const distDir = path.join(root, 'dist');
const crestsFile = path.join(root, 'src', 'data', 'officialCrests.ts');

const WINDOWS_RESERVED = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i;
const WINDOWS_INVALID_CHARS = /[<>:"|?*\\]/;

function fail(msg) {
  console.error(`[OFFLINE / WINDOWS CHECK FAILED] ${msg}`);
  process.exit(1);
}

function scanWindowsCompatibility(dirToScan, skipDirs = new Set()) {
  const issues = [];
  const seenLower = new Map();

  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (skipDirs.has(entry.name)) continue;
      const full = path.join(dir, entry.name);
      const rel = path.relative(root, full).replace(/\\/g, '/');

      if (entry.isSymbolicLink()) {
        issues.push(`Link simbólico incompatível com extração ZIP no Windows: ${rel}`);
      }

      // Windows treats any file whose first dot-segment is a device name (e.g., aux.png, con.tar.gz) as reserved
      const firstDotSegment = entry.name.split('.')[0];
      const baseNoExt = entry.isDirectory()
        ? entry.name
        : path.basename(entry.name, path.extname(entry.name));

      if (WINDOWS_RESERVED.test(firstDotSegment) || WINDOWS_RESERVED.test(baseNoExt)) {
        issues.push(`Nome reservado do Windows: ${rel}`);
      }
      if (WINDOWS_INVALID_CHARS.test(entry.name) || /[\x00-\x1f]/.test(entry.name)) {
        issues.push(`Caractere inválido no Windows: ${rel}`);
      }
      if (/[. ]$/.test(entry.name)) {
        issues.push(`Espaço ou ponto no final do nome: ${rel}`);
      }

      const lowerRel = rel.toLowerCase();
      if (seenLower.has(lowerRel)) {
        issues.push(`Colisão de maiúsculas/minúsculas (NTFS): ${seenLower.get(lowerRel)} <-> ${rel}`);
      } else {
        seenLower.set(lowerRel, rel);
      }

      if (entry.isDirectory()) walk(full);
    }
  }

  walk(dirToScan);
  return issues;
}

if (!fs.existsSync(distDir)) {
  fail('Pasta dist/ não encontrada. Execute "npm run build" antes.');
}

const requiredFiles = [
  'index.html',
  'src/assets/images/coach_preset_portrait_1797031003658.jpg',
  'assets/aistudio/WhatsApp_Image_2026-12-14_at_21.27.20_7f40ce1b.jpeg',
];

for (const rel of requiredFiles) {
  const full = path.join(distDir, rel);
  if (!fs.existsSync(full)) {
    fail(`Recurso obrigatório ausente no build offline: dist/${rel}`);
  }
}

const requiredElectronAndBackups = [
  'electron/main.cjs',
  'electron/preload.cjs',
  'electron/update-config.json',
  'electron-builder.json',
  '.github/workflows/release-update.yml',
  'backups/fmb-backup-original.tar.gz',
  'backups/BACKUP_MANIFEST.txt',
];

for (const rel of requiredElectronAndBackups) {
  if (!fs.existsSync(path.join(root, rel))) {
    fail(`Arquivo estrutural/backup obrigatório ausente: ${rel}`);
  }
}

const updateCfg = JSON.parse(fs.readFileSync(path.join(root, 'electron/update-config.json'), 'utf8'));
if (!updateCfg.manifestUrl && (!updateCfg.githubOwner || !updateCfg.githubRepo)) {
  fail('electron/update-config.json está sem githubOwner/githubRepo configurados para o atualizador.');
}

// Verify every crest path declared in officialCrests.ts exists in dist/ and public/
const crestsSrc = fs.readFileSync(crestsFile, 'utf8');
const crestMatches = [...crestsSrc.matchAll(/"(\/crests\/[^"]+)"/g)].map((m) => m[1]);
const missingCrests = [];
for (const crestUrl of crestMatches) {
  const rel = crestUrl.replace(/^\//, '');
  if (!fs.existsSync(path.join(root, 'public', rel)) || !fs.existsSync(path.join(distDir, rel))) {
    missingCrests.push(rel);
  }
}
if (missingCrests.length > 0) {
  fail(`Escudos ausentes em public/ ou dist/: ${missingCrests.slice(0, 10).join(', ')} (total: ${missingCrests.length})`);
}

// Verify all asset references in src/ and index.html exist in public/ or src/
const srcRefs = [];
function collectSourceFiles(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) collectSourceFiles(full);
    else if (/\.(ts|tsx|js|jsx|css|html)$/.test(entry.name)) srcRefs.push(full);
  }
}
collectSourceFiles(path.join(root, 'src'));
srcRefs.push(path.join(root, 'index.html'));

const missingAssets = [];
for (const file of srcRefs) {
  const txt = fs.readFileSync(file, 'utf8');
  const matches = txt.matchAll(/["'`](\/(?:crests|assets|src\/assets)\/[^"'`$\s]+)["'`]/g);
  for (const m of matches) {
    const ref = m[1];
    const rel = ref.replace(/^\//, '');
    const diskPath = rel.startsWith('src/') ? path.join(root, rel) : path.join(root, 'public', rel);
    const distPath = path.join(distDir, rel);
    if (!fs.existsSync(diskPath) || !fs.existsSync(distPath)) {
      missingAssets.push(`${path.relative(root, file)} -> ${ref}`);
    }
  }
}
if (missingAssets.length > 0) {
  fail(`Referências de mídia ausentes: ${missingAssets.slice(0, 10).join(', ')} (total: ${missingAssets.length})`);
}

const winIssues = scanWindowsCompatibility(root, new Set(['node_modules', '.git', 'release', 'exports']));
if (winIssues.length > 0) {
  fail(`Incompatibilidades com Windows detectadas:\n- ${winIssues.join('\n- ')}`);
}

const indexHtml = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
const externalUrls = [...indexHtml.matchAll(/https?:\/\/[^\s"'<>]+/g)].map((m) => m[0]);

console.log('=== Verificação Offline, Windows e ZIP — Football Manager Brasil ===');
console.log('- dist/index.html: OK');
console.log('- Estrutura Electron e Backups preservados: OK');
console.log(`- Escudos verificados: ${crestMatches.length} / ${crestMatches.length} presentes`);
console.log('- Todas as referências de mídia em src/ e index.html: OK');
console.log('- Nomes de arquivos compatíveis com Windows (NTFS/WinRAR/ZIP): OK (0 erros)');
console.log(
  externalUrls.length === 0
    ? '- Dependências externas em dist/index.html: Nenhuma (100% offline)'
    : `- URLs externas não bloqueantes em dist/index.html: ${externalUrls.join(', ')}`
);
