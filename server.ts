import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { v2 as cloudinary } from 'cloudinary';
import express from 'express';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';
import { WebSocket, WebSocketServer } from 'ws';

interface FirebaseAppletConfig {
  projectId?: string;
}

interface StrokePayload {
  id: string;
  userId: string;
  userName: string;
  color: string;
  size: number;
  tool: 'pen' | 'marker' | 'eraser';
  points: number[];
  createdAt: number;
}

interface ChatNote {
  id: string;
  userId: string;
  userName: string;
  crewId: string;
  text: string;
  createdAt: number;
}

interface ConnectedClient {
  ws: WebSocket;
  userId: string;
  userName: string;
  crewId: string;
  color: string;
  authenticated: boolean;
  cursor: { x: number; y: number } | null;
}

interface StudioRoom {
  id: string;
  name: string;
  strokes: StrokePayload[];
  notes: ChatNote[];
  clients: Map<WebSocket, ConnectedClient>;
}

const PORT = Number(process.env.PORT) || 3000;
const ROOT_DIR = process.cwd();
const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_VIDEO_BYTES = 20 * 1024 * 1024; // 20 MB

if (process.env.CLOUDINARY_URL?.trim()) {
  cloudinary.config({ secure: true });
}

// Load Firebase projectId for ID token verification (no IAM required)
let firebaseProjectId = process.env.FIREBASE_PROJECT_ID?.trim() || '';
const configPath = path.resolve(ROOT_DIR, 'firebase-applet-config.json');
if (!firebaseProjectId && fs.existsSync(configPath)) {
  try {
    const raw = JSON.parse(fs.readFileSync(configPath, 'utf-8')) as FirebaseAppletConfig;
    if (raw.projectId && raw.projectId !== 'remixed-project-id') {
      firebaseProjectId = raw.projectId;
    }
  } catch (err) {
    console.error('Failed to read firebase-applet-config.json:', err);
  }
}

const adminApp = firebaseProjectId
  ? getApps().length
    ? getApp()
    : initializeApp({ projectId: firebaseProjectId })
  : null;

const adminAuth = adminApp ? getAuth(adminApp) : null;

async function verifyBearerToken(authHeader: string | undefined) {
  if (!adminAuth || !authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) return null;
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    if (!decoded.email_verified) return null;
    return decoded;
  } catch {
    return null;
  }
}

const ALLOWED_MIME_EXTENSIONS: Record<string, { ext: string; mediaType: 'image' | 'video' }> = {
  'image/jpeg': { ext: '.jpg', mediaType: 'image' },
  'image/png': { ext: '.png', mediaType: 'image' },
  'image/webp': { ext: '.webp', mediaType: 'image' },
  'image/gif': { ext: '.gif', mediaType: 'image' },
  'video/mp4': { ext: '.mp4', mediaType: 'video' },
  'video/webm': { ext: '.webm', mediaType: 'video' },
  'video/quicktime': { ext: '.mov', mediaType: 'video' },
};

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_VIDEO_BYTES },
});

const rooms = new Map<string, StudioRoom>();

function getOrCreateRoom(roomId: string, customName?: string): StudioRoom {
  const cleanId = roomId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) || 'sala-principal';
  let room = rooms.get(cleanId);
  if (!room) {
    const defaultNames: Record<string, string> = {
      'sala-principal': 'Sala Principal do Coletivo',
      'urban-sketch': 'Rascunho Urbano & Perspectiva',
      'personagens': 'Laboratório de Personagens',
    };
    room = {
      id: cleanId,
      name: customName?.trim().slice(0, 60) || defaultNames[cleanId] || `Sala ${cleanId}`,
      strokes: [],
      notes: [],
      clients: new Map(),
    };
    rooms.set(cleanId, room);
  }
  return room;
}

// Pre-seed default rooms
getOrCreateRoom('sala-principal');
getOrCreateRoom('urban-sketch');
getOrCreateRoom('personagens');

function serializeUsers(room: StudioRoom) {
  return Array.from(room.clients.values()).map((c) => ({
    userId: c.userId,
    userName: c.userName,
    crewId: c.crewId,
    color: c.color,
    authenticated: c.authenticated,
    cursor: c.cursor,
  }));
}

function broadcastToRoom(room: StudioRoom, payload: unknown, excludeWs?: WebSocket) {
  const raw = JSON.stringify(payload);
  for (const [clientWs] of room.clients) {
    if (clientWs !== excludeWs && clientWs.readyState === WebSocket.OPEN) {
      clientWs.send(raw);
    }
  }
}

const CURSOR_COLORS = ['#E11D48', '#2563EB', '#059669', '#D97706', '#7C3AED', '#0D9488'];

interface ParsedLetterboxdItem {
  id: string;
  filmTitle: string;
  filmYear: string;
  rating: number;
  watchedDate: string;
  liked: boolean;
  rewatch: boolean;
  link: string;
  posterUrl: string;
  reviewText: string;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_m, dec) => String.fromCharCode(Number(dec)));
}

function extractXmlTag(block: string, tagName: string): string {
  const escaped = tagName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = block.match(new RegExp(`<${escaped}[^>]*>([\\s\\S]*?)</${escaped}>`, 'i'));
  if (!match) return '';
  let value = match[1].trim();
  const cdata = value.match(/^<!\[CDATA\[([\s\S]*?)\]\]>$/);
  if (cdata) value = cdata[1].trim();
  return value;
}

function parseLetterboxdRss(xml: string): ParsedLetterboxdItem[] {
  const itemMatches = xml.match(/<item>[\s\S]*?<\/item>/gi) || [];
  const results: ParsedLetterboxdItem[] = [];

  for (const itemXml of itemMatches) {
    if (results.length >= 24) break;
    const filmTitleRaw = extractXmlTag(itemXml, 'letterboxd:filmTitle');
    if (!filmTitleRaw) continue;

    const guid = extractXmlTag(itemXml, 'guid') || `${filmTitleRaw}-${results.length}`;
    const filmYear = extractXmlTag(itemXml, 'letterboxd:filmYear').slice(0, 10);
    const ratingStr = extractXmlTag(itemXml, 'letterboxd:memberRating');
    const ratingNum = ratingStr ? Number.parseFloat(ratingStr) : 0;
    const rating = Number.isFinite(ratingNum) ? Math.min(5, Math.max(0, ratingNum)) : 0;
    const watchedDate = extractXmlTag(itemXml, 'letterboxd:watchedDate').slice(0, 30);
    const liked = extractXmlTag(itemXml, 'letterboxd:memberLike').toLowerCase() === 'yes';
    const rewatch = extractXmlTag(itemXml, 'letterboxd:rewatch').toLowerCase() === 'yes';
    const rawLink = extractXmlTag(itemXml, 'link');
    const link = rawLink.startsWith('https://letterboxd.com/') ? rawLink.slice(0, 500) : '';

    const descHtml = extractXmlTag(itemXml, 'description');
    const imgMatch = descHtml.match(/<img[^>]+src=["']([^"']+)["']/i);
    const rawPoster = imgMatch ? imgMatch[1] : '';
    const posterUrl = rawPoster.startsWith('https://') ? rawPoster.slice(0, 500) : '';

    const cleanText = decodeHtmlEntities(
      descHtml
        .replace(/<p>\s*<img[^>]*>\s*<\/p>/gi, '')
        .replace(/<p>\s*<em>\s*This review may contain spoilers\.\s*<\/em>\s*<\/p>/gi, '')
        .replace(/<\/p>\s*<p>/gi, '\n\n')
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<[^>]+>/g, ''),
    ).trim();

    const isDefaultLogLine = /^Watched on [A-Za-z]+ [A-Za-z]+ \d{1,2}, \d{4}\.?$/i.test(cleanText);
    const reviewText = isDefaultLogLine ? '' : cleanText.slice(0, 2000);

    results.push({
      id: guid.slice(0, 120),
      filmTitle: decodeHtmlEntities(filmTitleRaw).slice(0, 120),
      filmYear,
      rating,
      watchedDate,
      liked,
      rewatch,
      link,
      posterUrl,
      reviewText,
    });
  }

  return results;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // Health endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // List active collaborative rooms
  app.get('/api/studio/rooms', (_req, res) => {
    const list = Array.from(rooms.values()).map((r) => ({
      id: r.id,
      name: r.name,
      activeArtists: r.clients.size,
      strokesCount: r.strokes.length,
    }));
    res.json({ rooms: list });
  });

  // Fetch public Letterboxd RSS diary & reviews (strictly pinned host, zero SSRF)
  app.get('/api/letterboxd/:username/feed', async (req, res) => {
    const rawUsername = (req.params.username || '').trim().toLowerCase();
    if (!/^[a-z0-9_]{1,40}$/.test(rawUsername)) {
      res.status(400).json({ error: 'Nome de usuário do Letterboxd inválido.' });
      return;
    }

    const feedUrl = `https://letterboxd.com/${rawUsername}/rss/`;
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      const response = await fetch(feedUrl, {
        headers: { 'User-Agent': 'CreatCrew/1.0' },
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (response.status === 404) {
        res.status(404).json({ error: 'Perfil não encontrado no Letterboxd.' });
        return;
      }
      if (!response.ok) {
        res.status(502).json({ error: 'Não foi possível consultar o Letterboxd no momento.' });
        return;
      }

      const xml = await response.text();
      const items = parseLetterboxdRss(xml);
      res.json({
        username: rawUsername,
        profileUrl: `https://letterboxd.com/${rawUsername}/`,
        items,
      });
    } catch (err) {
      console.error('Letterboxd RSS fetch error:', err);
      res.status(502).json({ error: 'Tempo esgotado ao conectar com o Letterboxd.' });
    }
  });

  // Authenticated media upload to Cloudinary (images <= 10 MB, short videos <= 20 MB)
  app.post(
    '/api/media/upload',
    async (req, res, next) => {
      const decoded = await verifyBearerToken(req.headers.authorization);
      if (!decoded) {
        res.status(401).json({ error: 'Autenticação necessária com e-mail verificado.' });
        return;
      }
      res.locals.authUser = decoded;
      next();
    },
    (req, res, next) => {
      upload.single('file')(req, res, (err: unknown) => {
        if (err instanceof multer.MulterError) {
          if (err.code === 'LIMIT_FILE_SIZE') {
            res.status(413).json({
              error: 'Arquivo excede o limite máximo (10 MB para imagens e 20 MB para vídeos).',
            });
            return;
          }
          res.status(400).json({ error: 'Erro ao processar o arquivo enviado.' });
          return;
        }
        if (err) {
          res.status(400).json({ error: 'Não foi possível ler o arquivo enviado.' });
          return;
        }
        next();
      });
    },
    async (req, res) => {
      try {
        if (!process.env.CLOUDINARY_URL?.trim()) {
          res.status(503).json({ error: 'Serviço de upload Cloudinary não configurado no servidor.' });
          return;
        }

        if (!req.file) {
          res.status(400).json({ error: 'Nenhum arquivo enviado.' });
          return;
        }

        const spec = ALLOWED_MIME_EXTENSIONS[req.file.mimetype];
        if (!spec) {
          res.status(400).json({
            error: 'Formato não suportado. Envie JPG, PNG, WEBP, GIF, MP4, WEBM ou MOV.',
          });
          return;
        }

        if (spec.mediaType === 'image' && req.file.size > MAX_IMAGE_BYTES) {
          res.status(413).json({ error: 'Imagens devem ter no máximo 10 MB.' });
          return;
        }
        if (spec.mediaType === 'video' && req.file.size > MAX_VIDEO_BYTES) {
          res.status(413).json({ error: 'Vídeos devem ter no máximo 20 MB.' });
          return;
        }

        const fileBuffer = req.file.buffer;
        const uploaded = await new Promise<{ secure_url: string; public_id: string }>(
          (resolve, reject) => {
            const stream = cloudinary.uploader.upload_stream(
              {
                resource_type: 'auto',
                folder: 'creat-crew',
              },
              (error, result) => {
                if (error || !result?.secure_url || !result?.public_id) {
                  reject(error || new Error('Resposta inválida do Cloudinary.'));
                  return;
                }
                resolve({
                  secure_url: result.secure_url,
                  public_id: result.public_id,
                });
              },
            );
            stream.end(fileBuffer);
          },
        );

        res.status(201).json({
          url: uploaded.secure_url,
          secure_url: uploaded.secure_url,
          public_id: uploaded.public_id,
          mediaType: spec.mediaType,
        });
      } catch (err) {
        console.error('Cloudinary upload error:', err);
        res.status(500).json({ error: 'Erro ao enviar o arquivo para o Cloudinary.' });
      }
    },
  );

  const server = http.createServer(app);

  // WebSocket Server for Real-Time Drawing Collaboration (noServer to avoid aborting Vite dev upgrades)
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (request, socket, head) => {
    const requestUrl = request.url || '/';
    let pathname = '/';
    try {
      pathname = new URL(requestUrl, 'http://localhost').pathname;
    } catch {
      pathname = requestUrl.split('?')[0] || '/';
    }

    if (pathname === '/ws') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
      return;
    }

    if (process.env.NODE_ENV === 'production') {
      socket.destroy();
    }
  });

  wss.on('connection', (ws) => {
    let currentRoom: StudioRoom | null = null;
    let currentClient: ConnectedClient | null = null;

    ws.on('message', async (rawData) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(rawData.toString()) as Record<string, unknown>;
      } catch {
        return;
      }

      if (msg.type === 'room:join') {
        const roomId = typeof msg.roomId === 'string' ? msg.roomId : 'sala-principal';
        const roomName = typeof msg.roomName === 'string' ? msg.roomName : undefined;
        const token = typeof msg.token === 'string' ? msg.token : '';
        const requestedName = typeof msg.userName === 'string' ? msg.userName.trim().slice(0, 40) : '';
        const requestedCrewId = typeof msg.crewId === 'string' ? msg.crewId.trim().slice(0, 12) : '';

        let authenticated = false;
        let userId = `guest-${crypto.randomBytes(4).toString('hex')}`;
        let userName = requestedName || 'Visitante';
        let crewId = 'VISITANTE';

        if (token && adminAuth) {
          try {
            const decoded = await adminAuth.verifyIdToken(token);
            if (decoded.email_verified) {
              authenticated = true;
              userId = decoded.uid;
              userName = requestedName || decoded.name || decoded.email?.split('@')[0] || 'Artista';
              crewId = /^CC-[A-Z0-9]{6}$/.test(requestedCrewId) ? requestedCrewId : 'MEMBRO';
            }
          } catch {
            authenticated = false;
          }
        }

        // Leave previous room if switching
        if (currentRoom && currentClient) {
          currentRoom.clients.delete(ws);
          broadcastToRoom(currentRoom, {
            type: 'presence:updated',
            users: serializeUsers(currentRoom),
          });
        }

        const room = getOrCreateRoom(roomId, roomName);
        const color = CURSOR_COLORS[room.clients.size % CURSOR_COLORS.length];
        const client: ConnectedClient = {
          ws,
          userId,
          userName,
          crewId,
          color,
          authenticated,
          cursor: null,
        };

        currentRoom = room;
        currentClient = client;
        room.clients.set(ws, client);

        ws.send(
          JSON.stringify({
            type: 'room:init',
            roomId: room.id,
            roomName: room.name,
            authenticated,
            selfUserId: userId,
            selfColor: color,
            strokes: room.strokes,
            notes: room.notes,
            users: serializeUsers(room),
          }),
        );

        broadcastToRoom(
          room,
          {
            type: 'presence:updated',
            users: serializeUsers(room),
          },
          ws,
        );
        return;
      }

      if (!currentRoom || !currentClient) return;

      if (msg.type === 'cursor:move') {
        const x = typeof msg.x === 'number' && Number.isFinite(msg.x) ? msg.x : null;
        const y = typeof msg.y === 'number' && Number.isFinite(msg.y) ? msg.y : null;
        if (x === null || y === null) return;
        currentClient.cursor = { x, y };
        broadcastToRoom(
          currentRoom,
          {
            type: 'cursor:moved',
            userId: currentClient.userId,
            userName: currentClient.userName,
            color: currentClient.color,
            x,
            y,
          },
          ws,
        );
        return;
      }

      if (!currentClient.authenticated) {
        ws.send(JSON.stringify({ type: 'error', message: 'Faça login com seu e-mail para colaborar na tela.' }));
        return;
      }

      if (msg.type === 'stroke:add') {
        const rawStroke = msg.stroke as Partial<StrokePayload> | undefined;
        if (
          !rawStroke ||
          typeof rawStroke.id !== 'string' ||
          rawStroke.id.length > 64 ||
          !Array.isArray(rawStroke.points) ||
          rawStroke.points.length < 2 ||
          rawStroke.points.length > 10000
        ) {
          return;
        }
        // Idempotency guard
        if (currentRoom.strokes.some((s) => s.id === rawStroke.id)) {
          return;
        }

        const tool =
          rawStroke.tool === 'marker' || rawStroke.tool === 'eraser' ? rawStroke.tool : 'pen';
        const color =
          typeof rawStroke.color === 'string' && /^#[0-9A-Fa-f]{6}$/.test(rawStroke.color)
            ? rawStroke.color
            : '#111111';
        const size =
          typeof rawStroke.size === 'number' && Number.isFinite(rawStroke.size)
            ? Math.min(Math.max(rawStroke.size, 1), 64)
            : 4;
        const cleanPoints = rawStroke.points
          .filter((n): n is number => typeof n === 'number' && Number.isFinite(n))
          .slice(0, 10000);

        if (cleanPoints.length < 2) return;

        const stroke: StrokePayload = {
          id: rawStroke.id,
          userId: currentClient.userId,
          userName: currentClient.userName,
          color,
          size,
          tool,
          points: cleanPoints,
          createdAt: Date.now(),
        };

        currentRoom.strokes.push(stroke);
        if (currentRoom.strokes.length > 2000) {
          currentRoom.strokes.shift();
        }

        broadcastToRoom(currentRoom, {
          type: 'stroke:added',
          stroke,
        });
        return;
      }

      if (msg.type === 'stroke:undo') {
        for (let i = currentRoom.strokes.length - 1; i >= 0; i--) {
          if (currentRoom.strokes[i].userId === currentClient.userId) {
            const [removed] = currentRoom.strokes.splice(i, 1);
            broadcastToRoom(currentRoom, {
              type: 'stroke:removed',
              strokeId: removed.id,
            });
            break;
          }
        }
        return;
      }

      if (msg.type === 'canvas:clear') {
        currentRoom.strokes = [];
        broadcastToRoom(currentRoom, {
          type: 'canvas:cleared',
          by: currentClient.userName,
        });
        return;
      }

      if (msg.type === 'chat:send') {
        const text = typeof msg.text === 'string' ? msg.text.trim().slice(0, 300) : '';
        if (!text) return;
        const note: ChatNote = {
          id: crypto.randomUUID(),
          userId: currentClient.userId,
          userName: currentClient.userName,
          crewId: currentClient.crewId,
          text,
          createdAt: Date.now(),
        };
        currentRoom.notes.push(note);
        if (currentRoom.notes.length > 100) {
          currentRoom.notes.shift();
        }
        broadcastToRoom(currentRoom, {
          type: 'chat:message',
          message: note,
        });
      }
    });

    ws.on('close', () => {
      if (currentRoom && currentClient) {
        currentRoom.clients.delete(ws);
        broadcastToRoom(currentRoom, {
          type: 'presence:updated',
          users: serializeUsers(currentRoom),
        });
      }
    });
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Rota de API não encontrada.' });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: {
          server,
          path: '/vite-hmr',
        },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Creat Crew server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Creat Crew server:', err);
  process.exit(1);
});
