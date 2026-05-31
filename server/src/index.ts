import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';

dotenv.config({ path: '../.env' });

const app = express();
app.use(cors());
app.use(helmet());
app.use(express.json({ limit: '10mb' }));

// Healthcheck
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// In-memory store (can be swapped for Prisma/Postgres)
let store: { persons: any[]; relations: any[]; events: any[] } = { persons: [], relations: [], events: [] };

app.get('/api/persons', (_req, res) => res.json(store.persons));
app.get('/api/persons/:id', (req, res) => {
  const p = store.persons.find(x => x.id === req.params.id);
  p ? res.json(p) : res.status(404).json({ error: 'Not found' });
});
app.post('/api/persons', (req, res) => {
  const p = { ...req.body, id: req.body.id || `p-${Date.now()}` };
  store.persons.push(p); res.status(201).json(p);
});
app.put('/api/persons/:id', (req, res) => {
  const idx = store.persons.findIndex(x => x.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  store.persons[idx] = { ...store.persons[idx], ...req.body };
  res.json(store.persons[idx]);
});
app.delete('/api/persons/:id', (req, res) => {
  store.persons = store.persons.filter(x => x.id !== req.params.id);
  store.relations = store.relations.filter(r => r.from !== req.params.id && r.to !== req.params.id);
  res.status(204).send();
});

app.get('/api/relations', (_req, res) => res.json(store.relations));
app.post('/api/relations', (req, res) => {
  const r = { ...req.body, id: req.body.id || `rel-${Date.now()}` };
  store.relations.push(r); res.status(201).json(r);
});
app.delete('/api/relations/:id', (req, res) => {
  store.relations = store.relations.filter(r => r.id !== req.params.id);
  res.status(204).send();
});

app.get('/api/events', (_req, res) => res.json(store.events));
app.post('/api/events', (req, res) => {
  const e = { ...req.body, id: req.body.id || `evt-${Date.now()}` };
  store.events.push(e); res.status(201).json(e);
});

app.get('/api/stats', (_req, res) => {
  const total = store.persons.length;
  const living = store.persons.filter(p => !p.deathDate).length;
  const male = store.persons.filter(p => p.gender === 'MALE').length;
  const female = store.persons.filter(p => p.gender === 'FEMALE').length;
  res.json({ total, living, deceased: total - living, genderDistribution: { male, female, unknown: total - male - female }, generations: Math.ceil(total / 4) || 0 });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));
