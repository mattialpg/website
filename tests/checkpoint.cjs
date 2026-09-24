const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '..');
const [name, reportPath] = process.argv.slice(2);
if (!/^\d{2}-[a-z-]+$/.test(name || '')) throw new Error('Use a sequential descriptive checkpoint name.');
const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
if (!report.results.length || report.results.some(result => !result.pass)) throw new Error('Checkpoint requires passing regression results.');
const destination = path.join(root, 'checkpoints', name);
fs.mkdirSync(path.dirname(destination), { recursive: true });
fs.mkdirSync(destination); // Never overwrite an earlier checkpoint.
const manifest = [];
function copy(source, relative) {
  if (fs.statSync(source).isDirectory()) {
    fs.mkdirSync(path.join(destination, relative), { recursive: true });
    for (const entry of fs.readdirSync(source)) copy(path.join(source, entry), path.join(relative, entry));
  } else {
    fs.copyFileSync(source, path.join(destination, relative));
    manifest.push({ file: relative.replaceAll('\\', '/'), sha256: crypto.createHash('sha256').update(fs.readFileSync(source)).digest('hex') });
  }
}
for (const entry of fs.readdirSync(root, { withFileTypes:true })) {
  if ((entry.isFile() && /\.(html|css|js|png|svg|webp|jpe?g|ico)$/.test(entry.name)) || entry.name === 'assets') copy(path.join(root, entry.name), entry.name);
}
fs.writeFileSync(path.join(destination, 'validation.json'), JSON.stringify(report, null, 2));
fs.writeFileSync(path.join(destination, 'manifest.json'), JSON.stringify({ name, created:new Date().toISOString(), files:manifest }, null, 2));
console.log(`Saved ${name}: ${manifest.length} files, ${report.results.length} passing checks.`);
