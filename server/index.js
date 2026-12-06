import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import crypto from 'crypto';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const { MONGODB_URI, JWT_SECRET, ADMIN_PASSWORD, PORT = 5000 } = process.env;
if (!MONGODB_URI || !JWT_SECRET || !ADMIN_PASSWORD) {
  console.error('Missing MONGODB_URI, JWT_SECRET or ADMIN_PASSWORD. See README.');
  process.exit(1);
}
const defaults = JSON.parse(fs.readFileSync(path.join(__dirname, 'defaultData.json'), 'utf8'));

const Portfolio = mongoose.model('Portfolio', new mongoose.Schema(
  { key: { type: String, unique: true }, data: mongoose.Schema.Types.Mixed }, { timestamps: true }));
const Image = mongoose.model('Image', new mongoose.Schema(
  { data: Buffer, type: String }, { timestamps: true }));

const app = express();
app.set('trust proxy', 1);
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: '1mb' }));

const same = (a, b) => {
  const h = (x) => crypto.createHash('sha256').update(String(x ?? '')).digest();
  return crypto.timingSafeEqual(h(a), h(b));
};
const auth = (req, res, next) => {
  try {
    const t = (req.headers.authorization || '').replace(/^Bearer /, '');
    jwt.verify(t, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Please log in again.' });
  }
};

app.post('/api/login', rateLimit({ windowMs: 15 * 60 * 1000, limit: 10 }), (req, res) => {
  if (!same(req.body?.password, ADMIN_PASSWORD)) return res.status(401).json({ error: 'Wrong password.' });
  res.json({ token: jwt.sign({ admin: true }, JWT_SECRET, { expiresIn: '7d' }) });
});

app.get('/api/portfolio', async (req, res, next) => {
  try {
    const doc = await Portfolio.findOne({ key: 'main' }).lean();
    res.set('Cache-Control', 'no-store').json(doc?.data || defaults);
  } catch (e) { next(e); }
});

app.put('/api/portfolio', auth, async (req, res, next) => {
  try {
    const b = req.body;
    if (!b || typeof b !== 'object' || Array.isArray(b) || typeof b.name !== 'string')
      return res.status(400).json({ error: 'Invalid data.' });
    await Portfolio.findOneAndUpdate({ key: 'main' }, { data: b }, { upsert: true });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) =>
    /^image\/(jpeg|png|webp|gif)$/.test(file.mimetype) ? cb(null, true) : cb(new Error('Only JPG, PNG, WebP or GIF images.')),
});
app.post('/api/upload', auth, upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file.' });
    const img = await Image.create({ data: req.file.buffer, type: req.file.mimetype });
    res.json({ url: '/api/img/' + img._id });
  } catch (e) { next(e); }
});

app.get('/api/img/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.sendStatus(404);
    const img = await Image.findById(req.params.id);
    if (!img) return res.sendStatus(404);
    res.set({ 'Content-Type': img.type, 'Cache-Control': 'public, max-age=31536000, immutable' }).send(img.data);
  } catch (e) { next(e); }
});

app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

const dist = path.join(__dirname, '../client/dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.use((req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.use((err, req, res, next) => {
  console.error(err.message);
  res.status(err.status || 400).json({ error: err.message || 'Server error' });
});

app.listen(PORT, () => console.log('Server on port ' + PORT));
mongoose.connect(MONGODB_URI).then(() => console.log('MongoDB connected'))
  .catch((e) => console.error('MongoDB connection failed:', e.message));
