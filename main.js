import { program } from 'commander';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';

program
  .requiredOption('-h, --host <host>', 'server host')
  .requiredOption('-p, --port <port>', 'server port', (v) => {
    const port = Number(v);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      throw new Error(`Invalid port: ${v}`);
    }
    return port;
  })
  .requiredOption('-c, --cache <dir>', 'directory for photo files')
  .helpOption('--help', 'display help'); 

program.parse();
const { host, port, cache } = program.opts();

const uploadsDir = path.resolve(cache);
fs.mkdirSync(uploadsDir, { recursive: true });

const app = express();

app.get('/', (req, res) => {
  res.send('Inventory service is running');
});

app.listen(port, host, () => {
  console.log(`Server running at http://${host}:${port}`);
  console.log(`Photos directory: ${uploadsDir}`);
});