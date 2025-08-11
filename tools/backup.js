// Простая утилита для локальных бэкапов проекта в папку backups/
// Запуск: node tools/backup.js

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { pipeline } = require('stream');
const { promisify } = require('util');
const archiver = require('zlib');

// Используем встроенный zlib через gzip для простоты (получится .tgz)
// Чтобы получить .zip, можно подключить adm-zip или archiver, но избегаем внешних зависимостей

const projectRoot = process.cwd();
const backupsDir = path.join(projectRoot, 'backups');

function getTimestamp() {
  const pad = (n) => String(n).padStart(2, '0');
  const d = new Date();
  return (
    d.getFullYear().toString() +
    pad(d.getMonth() + 1) +
    pad(d.getDate()) + '-' +
    pad(d.getHours()) +
    pad(d.getMinutes()) +
    pad(d.getSeconds())
  );
}

function shouldExclude(relPath) {
  return (
    relPath.startsWith('backups' + path.sep) ||
    relPath === 'backups' ||
    relPath.startsWith('.git' + path.sep) ||
    relPath === '.git'
  );
}

function collectFiles(dir, base = dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    const rel = path.relative(base, full);
    if (shouldExclude(rel)) continue;
    if (entry.isDirectory()) {
      files.push(...collectFiles(full, base));
    } else if (entry.isFile()) {
      files.push(rel);
    }
  }
  return files;
}

function createTgzFromFiles(files, baseDir, outFile) {
  // Простейшая упаковка tar + gzip вручную избыточна; упростим: склеим JSON-дамп
  // Для надежного архива лучше использовать archiver/adm-zip/taffy, но избегаем зависимостей.
  // Здесь запишем список файлов и их содержимое в gzip JSON.
  const payload = {};
  for (const rel of files) {
    const full = path.join(baseDir, rel);
    payload[rel] = fs.readFileSync(full, 'utf-8');
  }
  const json = Buffer.from(JSON.stringify(payload));
  const gz = zlib.gzipSync(json, { level: 9 });
  fs.writeFileSync(outFile, gz);
}

function main() {
  if (!fs.existsSync(backupsDir)) fs.mkdirSync(backupsDir);
  const files = collectFiles(projectRoot, projectRoot);
  const outName = `backup-${getTimestamp()}.json.gz`;
  const outPath = path.join(backupsDir, outName);
  createTgzFromFiles(files, projectRoot, outPath);
  console.log(`Backup created: ${outPath}`);
}

main();


