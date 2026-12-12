import { program } from 'commander';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { pool } from './db.js';
import { createItemsRouter } from './routes/items.js';
import { notFound, errorHandler } from './errors.js';
import swaggerUi from 'swagger-ui-express';
import YAML from 'yaml';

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

const publicDir = path.join(import.meta.dirname, '..', 'public');
const openapiPath = path.join(import.meta.dirname, '..', 'docs', 'openapi.yaml');
const openapiSpec = YAML.parse(fs.readFileSync(openapiPath, 'utf8'));

const app = express();

app.use(express.static(publicDir));    
app.use('/docs', swaggerUi.serve, swaggerUi.setup(openapiSpec));    
app.use(createItemsRouter(uploadsDir));    
app.use(notFound);                         
app.use(errorHandler);          

try {
  const { rows } = await pool.query('SELECT version()');
  console.log('Connected to PostgreSQL:', rows[0].version);
} catch (err) {
  console.error('Cannot connect to database:', err.message);
  process.exit(1);
}

app.listen(port, host, () => {
  console.log(`Server running at http://${host}:${port}`);
  console.log(`Photos directory: ${uploadsDir}`);
  console.log(`Public directory: ${publicDir}`);
});