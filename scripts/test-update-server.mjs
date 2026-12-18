import fs from 'fs';
import http from 'http';
import path from 'path';

const updatesDir = path.join(process.cwd(), 'release', 'updates');
const port = Number(process.env.UPDATE_TEST_PORT || 4178);

if (!fs.existsSync(updatesDir)) {
  console.error('Pasta release/updates/ não encontrada. Execute "npm run update:pack" primeiro.');
  process.exit(1);
}

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  const rel = urlPath === '/' ? 'manifest.json' : urlPath.replace(/^\/+/, '');
  const target = path.resolve(updatesDir, rel);

  if (!target.startsWith(updatesDir + path.sep) || !fs.existsSync(target) || fs.statSync(target).isDirectory()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
    return;
  }

  const ext = path.extname(target).toLowerCase();
  const contentType =
    ext === '.json'
      ? 'application/json; charset=utf-8'
      : ext === '.zip'
        ? 'application/zip'
        : 'application/octet-stream';

  res.writeHead(200, {
    'Content-Type': contentType,
    'Content-Length': fs.statSync(target).size,
    'Access-Control-Allow-Origin': '*',
    'Cache-Control': 'no-cache',
  });
  fs.createReadStream(target).pipe(res);
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Servidor local de testes de atualização ativo em:`);
  console.log(`  Manifesto: http://127.0.0.1:${port}/manifest.json`);
  console.log(`  Pasta:     ${updatesDir}`);
  console.log('Pressione Ctrl+C para encerrar.');
});
