import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isCompiledServer = path.basename(__filename) === 'server.js';
const isProduction = process.env.NODE_ENV === 'production' || isCompiledServer;

function getConfiguredApiKey(): string | null {
  const raw = process.env.GEMINI_API_KEY?.trim();
  if (!raw || raw === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return raw;
}

const SprintBotRequestSchema = z.object({
  message: z.string().trim().min(1).max(1000),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        text: z.string().max(2000),
      })
    )
    .max(12)
    .optional(),
  context: z.record(z.string(), z.unknown()).optional(),
});

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/sprintbot/status', (_req, res) => {
    const apiKey = getConfiguredApiKey();
    res.json({ aiAvailable: Boolean(apiKey) });
  });

  app.post('/api/sprintbot', async (req, res) => {
    const parsed = SprintBotRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'INVALID_REQUEST', message: 'Provide a valid question.' });
      return;
    }

    const apiKey = getConfiguredApiKey();
    if (!apiKey) {
      res.status(503).json({
        error: 'AI_NOT_CONFIGURED',
        message: 'Gemini API key is not configured on the server.',
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const { message, history = [], context = {} } = parsed.data;

      const systemInstruction = [
        'You are SprintBot, the built-in Personal StudySprint Guide and Learning Assistant inside StudySprint AI.',
        'You have three core roles:',
        '1) Website Guide: give accurate, practical steps for using StudySprint AI pages (Command Dashboard, Study Logger, Study History, Learning Analytics, Revision Radar, Study Coach, Focus Timer, Weekly Goals, Achievements, Settings).',
        '2) Study Data Assistant: answer strictly using the provided live student context JSON (weekly hours, goal progress, weakest subject, neglected subjects, Study Signal Engine scores, streak, XP/level, badges).',
        '3) Learning Motivator: be supportive, concise, realistic, and non-judgmental.',
        'Strict Rules:',
        '- NEVER invent study sessions, exam scores, grades, or predictions not present in the provided context JSON.',
        '- Keep replies concise (2-4 clear sentences or brief dash bullets), helpful, and actionable.',
        '- Write clean plain text without Markdown bold asterisks (no ** or * syntax).',
        `- Live Student Data Context JSON: ${JSON.stringify(context)}`,
      ].join('\n');

      const recentHistory = history
        .slice(-6)
        .map((h) => `${h.role === 'user' ? 'Student' : 'SprintBot'}: ${h.text}`)
        .join('\n');

      const prompt = recentHistory
        ? `${recentHistory}\nStudent: ${message}\nSprintBot:`
        : message;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction,
        },
      });

      const replyText = response.text?.trim();
      if (!replyText) {
        res.status(502).json({
          error: 'EMPTY_AI_RESPONSE',
          message: 'AI service returned an empty response.',
        });
        return;
      }

      res.json({ reply: replyText, mode: 'ai' });
    } catch (error) {
      console.error('SprintBot API error:', error);
      res.status(502).json({
        error: 'AI_UPSTREAM_ERROR',
        message: 'Unable to reach AI assistant right now.',
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const rootDistPath = path.resolve(__dirname, 'dist');
    const distPath = fs.existsSync(rootDistPath)
      ? rootDistPath
      : path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distPath, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`StudySprint AI server listening on http://localhost:${PORT}`);
  });
}

createServer();
