const express = require('express');
const { openDatabase } = require('./database');
const { createHash, randomBytes, scrypt, timingSafeEqual } = require('node:crypto');
const { promisify } = require('node:util');
const { mkdirSync } = require('node:fs');
const path = require('node:path');
const catalog = require('./catalog');

const root = path.resolve(__dirname, '..');
const production = process.env.NODE_ENV === 'production';
const cookieName = 'cs_visual_lab_session';
const sessionLifetime = 8 * 60 * 60 * 1000;
const cookieOptions = { httpOnly: true, sameSite: 'lax', secure: production, path: '/' };
const deriveKey = promisify(scrypt);
const lessonIds = new Set(catalog.map(lesson => lesson.id));

function tokenHash(token) {
  return createHash('sha256').update(token).digest('hex');
}

function sessionKey(req) {
  const match = req.headers.cookie?.match(/(?:^|;\s*)cs_visual_lab_session=([a-f0-9]{64})(?:;|$)/);
  return match ? tokenHash(match[1]) : null;
}

async function initialize(db, credentials) {
  await db.batch([
    'CREATE TABLE IF NOT EXISTS users (username TEXT PRIMARY KEY, role TEXT NOT NULL, salt TEXT NOT NULL, password_hash TEXT NOT NULL)',
    'CREATE TABLE IF NOT EXISTS lessons (id TEXT PRIMARY KEY, path TEXT NOT NULL)',
    'CREATE TABLE IF NOT EXISTS completions (username TEXT NOT NULL REFERENCES users(username), lesson_id TEXT NOT NULL REFERENCES lessons(id), completed_at TEXT NOT NULL, PRIMARY KEY (username, lesson_id))',
    'CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, username TEXT NOT NULL REFERENCES users(username), expires_at INTEGER NOT NULL)',
  ]);

  const accounts = [];
  for (const { username, role, password } of credentials) {
    const salt = randomBytes(16).toString('hex');
    const hash = await deriveKey(password, salt, 64);
    accounts.push({
      sql: 'INSERT OR IGNORE INTO users (username, role, salt, password_hash) VALUES (?, ?, ?, ?)',
      args: [username, role, salt, hash.toString('hex')],
    });
  }
  await db.batch([
    ...accounts,
    ...catalog.map(lesson => ({
      sql: 'INSERT INTO lessons (id, path) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET path = excluded.path',
      args: [lesson.id, lesson.path],
    })),
  ]);
}

function createApp(db) {
  const app = express();
  app.disable('x-powered-by');
  if (process.env.RENDER === 'true') app.set('trust proxy', 1);

  const api = express.Router();
  const loginAttempts = new Map();
  const loginWindowMs = 15 * 60 * 1000;
  let nextSweep = 0;
  app.use('/api', api);
  api.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    if (req.method !== 'GET' && !req.is('application/json')) {
      return res.status(415).json({ error: 'JSON 요청이 필요합니다' });
    }
    next();
  });
  api.use(express.json({ limit: '4kb' }));

  api.get('/health', async (req, res) => {
    await db.execute('SELECT 1');
    res.json({ ok: true });
  });
  api.get('/lessons', (req, res) => res.json(catalog));
  function limitAuth(req, res, next) {
    const attemptTime = Date.now();
    if (attemptTime >= nextSweep) {
      for (const [ip, attempts] of loginAttempts) {
        if (attempts.until <= attemptTime) loginAttempts.delete(ip);
      }
      nextSweep = attemptTime + 60_000;
    }
    let attempts = loginAttempts.get(req.ip);
    if (!attempts || attempts.until <= attemptTime) {
      attempts = { until: attemptTime + loginWindowMs, count: 0 };
      loginAttempts.set(req.ip, attempts);
    }
    if (attempts.count >= 20) {
      res.set('Retry-After', String(Math.ceil((attempts.until - attemptTime) / 1000)));
      return res.status(429).json({ error: '시도가 너무 많습니다. 잠시 후 다시 시도해 주세요' });
    }
    attempts.count++;
    res.locals.authAttempts = attempts;
    next();
  }

  function sendSession(res, token, username, role, status = 200) {
    res.cookie(cookieName, token, { ...cookieOptions, maxAge: sessionLifetime });
    res.status(status).json({ username, role });
  }

  api.post('/register', limitAuth, async (req, res) => {
    const { username: input, password } = req.body ?? {};
    if (typeof input !== 'string' || input.length < 3 || input.length > 20 || /[^a-zA-Z0-9_]/.test(input)) {
      return res.status(400).json({ error: '아이디는 영문, 숫자, 밑줄로 3~20자 입력해 주세요' });
    }
    if (typeof password !== 'string' || [...password].length < 5) {
      return res.status(400).json({ error: '비밀번호를 5자 이상 입력해 주세요' });
    }

    const username = input.toLowerCase();
    const salt = randomBytes(16).toString('hex');
    const hash = await deriveKey(password, salt, 64);
    const token = randomBytes(32).toString('hex');
    const [{ rows }] = await db.batch([
      {
        sql: "INSERT INTO users (username, role, salt, password_hash) VALUES (?, 'student', ?, ?) ON CONFLICT(username) DO NOTHING RETURNING username",
        args: [username, salt, hash.toString('hex')],
      },
      {
        sql: 'INSERT INTO sessions SELECT ?, username, ? FROM users WHERE username = ? AND salt = ?',
        args: [tokenHash(token), Date.now() + sessionLifetime, username, salt],
      },
      {
        sql: 'DELETE FROM sessions WHERE token_hash = ? AND EXISTS (SELECT 1 FROM users WHERE username = ? AND salt = ?)',
        args: [sessionKey(req), username, salt],
      },
    ]);
    if (!rows.length) {
      return res.status(409).json({ error: '이미 사용 중인 아이디입니다' });
    }
    sendSession(res, token, username, 'student', 201);
  });

  api.post('/login', limitAuth, async (req, res) => {
    const { username: input, password } = req.body ?? {};
    if (typeof input !== 'string' || input.length > 64 || typeof password !== 'string') {
      return res.status(400).json({ error: '아이디와 비밀번호를 확인해 주세요' });
    }
    const username = input.toLowerCase();
    const { rows: [account] } = await db.execute({
      sql: 'SELECT role, salt, password_hash FROM users WHERE username = ?',
      args: [username],
    });
    const hash = await deriveKey(password, account?.salt ?? 'invalid-account', 64);
    if (!account || !timingSafeEqual(hash, Buffer.from(account.password_hash, 'hex'))) {
      return res.status(401).json({ error: '아이디 또는 비밀번호가 올바르지 않습니다' });
    }
    res.locals.authAttempts.count--;
    const token = randomBytes(32).toString('hex');
    const now = Date.now();
    await db.batch([
      { sql: 'DELETE FROM sessions WHERE expires_at <= ? OR token_hash = ?', args: [now, sessionKey(req)] },
      { sql: 'INSERT INTO sessions VALUES (?, ?, ?)', args: [tokenHash(token), username, now + sessionLifetime] },
    ]);
    sendSession(res, token, username, account.role);
  });
  api.post('/logout', async (req, res) => {
    await db.execute({ sql: 'DELETE FROM sessions WHERE token_hash = ?', args: [sessionKey(req)] });
    res.clearCookie(cookieName, cookieOptions).json({ ok: true });
  });

  async function loadAccount(req, res, next) {
    const key = sessionKey(req);
    if (key) {
      const { rows: [account] } = await db.execute({
        sql: 'SELECT u.username, u.role FROM sessions s JOIN users u ON u.username = s.username WHERE s.token_hash = ? AND s.expires_at > ?',
        args: [key, Date.now()],
      });
      req.account = account;
    }
    next();
  }

  function requireAccount(req, res, next) {
    if (!req.account) return res.status(401).json({ error: '로그인이 필요합니다' });
    next();
  }

  api.get('/session', loadAccount, (req, res) => res.json({ account: req.account ?? null }));
  api.get('/progress', loadAccount, requireAccount, async (req, res) => {
    const { rows } = await db.execute({
      sql: 'SELECT lesson_id FROM completions WHERE username = ?',
      args: [req.account.username],
    });
    res.json(rows.map(row => row.lesson_id).filter(id => lessonIds.has(id)));
  });
  api.post('/progress', loadAccount, requireAccount, async (req, res) => {
    const { lessonId, completed = true } = req.body ?? {};
    if (!lessonIds.has(lessonId)) return res.status(400).json({ error: '등록된 단원을 선택해 주세요' });
    if (typeof completed !== 'boolean') return res.status(400).json({ error: '학습 완료 상태를 확인해 주세요' });
    await db.execute(completed ? {
      sql: 'INSERT OR IGNORE INTO completions (username, lesson_id, completed_at) VALUES (?, ?, ?)',
      args: [req.account.username, lessonId, new Date().toISOString()],
    } : {
      sql: 'DELETE FROM completions WHERE username = ? AND lesson_id = ?',
      args: [req.account.username, lessonId],
    });
    res.json({ lessonId });
  });
  api.get('/admin/progress', loadAccount, requireAccount, async (req, res) => {
    if (req.account.role !== 'admin') return res.status(403).json({ error: '관리자 계정이 필요합니다' });
    const { rows } = await db.execute(
      'SELECT u.username, u.role, c.lesson_id FROM users u LEFT JOIN completions c ON c.username = u.username ORDER BY u.username'
    );
    const summaries = new Map();
    for (const { username, role, lesson_id } of rows) {
      if (!summaries.has(username)) summaries.set(username, { username, role, completed: 0 });
      if (lessonIds.has(lesson_id)) summaries.get(username).completed++;
    }
    res.json({ total: catalog.length, accounts: [...summaries.values()] });
  });
  api.use((req, res) => res.status(404).json({ error: '요청한 기능을 찾을 수 없습니다' }));

  for (const directory of ['subjects', 'shared', 'assets']) {
    app.use('/' + directory, express.static(path.join(root, directory)));
  }
  app.get(['/', '/index.html'], (req, res) => res.sendFile(path.join(root, 'index.html')));
  app.get(['/login', '/register', '/learning-records', '/my-learning'], (req, res) => {
    res.sendFile(path.join(root, 'account.html'));
  });
  app.get('/app.js', (req, res) => res.sendFile(path.join(root, 'app.js')));
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    if (err.status >= 400 && err.status < 500) {
      return res.status(err.status).json({ error: '요청 형식을 확인해 주세요' });
    }
    console.error('Server request failed:', err.code ?? err.name);
    res.status(500).json({ error: '서버 오류가 발생했습니다' });
  });
  return app;
}

async function main() {
  const url = process.env.TURSO_DATABASE_URL;
  const localPracticePassword = !production && !url && !process.env.ADMIN_PASSWORD;
  const credentials = [
    { username: 'test', role: 'student', password: process.env.TEST_PASSWORD || (production ? '' : 'test-local-1234') },
    { username: 'admin', role: 'admin', password: process.env.ADMIN_PASSWORD || (localPracticePassword ? 'admin' : '') },
  ];
  const protectedCredentials = localPracticePassword ? credentials.slice(0, 1) : credentials;
  if (protectedCredentials.some(({ password }) => password.length < 12 || password.length > 256) ||
      credentials[0].password === credentials[1].password) {
    throw new Error('Set distinct TEST_PASSWORD and ADMIN_PASSWORD values of 12–256 characters.');
  }
  if (production && (!url || !process.env.TURSO_AUTH_TOKEN)) {
    throw new Error('Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN for production.');
  }
  if (!url) mkdirSync(path.join(root, '.data'), { recursive: true });
  const db = openDatabase({
    url,
    token: process.env.TURSO_AUTH_TOKEN,
    filename: path.join(root, '.data', 'cs-visual-lab.db'),
  });
  await initialize(db, credentials);
  const port = process.env.PORT || 3000;
  const host = localPracticePassword ? '127.0.0.1' : '0.0.0.0';
  createApp(db).listen(port, host, () => console.log('CS Visual Lab listening on port', port));
}

if (require.main === module) {
  main().catch(error => {
    console.error('Startup failed:', error.code ?? error.message);
    process.exitCode = 1;
  });
}

module.exports = { createApp, initialize };
