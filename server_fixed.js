const express = require('express');
const path = require('path');

const app = express();
const PORT = 4000;

app.use(express.json());
// Обслуживаем статические файлы из папки public
app.use(express.static('public'));

// --- Хранилище данных (in-memory) ---
let users = {};
let plans = {};
let habits = {};
let moods = {};
let logs = {};

// --- API Маршруты ---

// Auth
app.post('/api/auth/register', (req, res) => {
  const id = Date.now().toString();
  users[id] = { id, email: req.body.email, password: req.body.password, name: req.body.username };
  res.json({ user: users[id] });
});

app.post('/api/auth/login', (req, res) => {
  const user = Object.values(users).find(u => u.email === req.body.email && u.password === req.body.password);
  if (user) {
    res.json({ session: { user }, user });
  } else {
    res.status(400).json({ error: 'Неверный email или пароль' });
  }
});

// Plans
app.get('/api/data/plans/:userId', (req, res) => res.json(plans[req.params.userId] || []));
app.post('/api/data/plans', (req, res) => {
  const { user_id, ...plan } = req.body;
  if (!plans[user_id]) plans[user_id] = [];
  plans[user_id].push(plan);
  res.json(plan);
});
app.put('/api/data/plans/:id', (req, res) => res.json(req.body));
app.delete('/api/data/plans/:id', (req, res) => res.json({ success: true }));

// Habits
app.get('/api/data/habits/:userId', (req, res) => res.json(habits[req.params.userId] || []));
app.post('/api/data/habits', (req, res) => {
  const { user_id, ...habit } = req.body;
  if (!habits[user_id]) habits[user_id] = [];
  habits[user_id].push(habit);
  res.json(habit);
});
app.delete('/api/data/habits/:id', (req, res) => res.json({ success: true }));

// Moods
app.get('/api/data/moods/:userId', (req, res) => res.json(moods[req.params.userId] || []));
app.post('/api/data/moods', (req, res) => {
  const { user_id, ...mood } = req.body;
  if (!moods[user_id]) moods[user_id] = [];
  const existing = moods[user_id].findIndex(m => m.date === mood.date);
  if (existing >= 0) moods[user_id][existing] = mood;
  else moods[user_id].push(mood);
  res.json(mood);
});

// Habit Logs
app.get('/api/data/habit-logs/:userId', (req, res) => res.json(logs[req.params.userId] || []));
app.post('/api/data/habit-logs', (req, res) => {
  const { user_id, ...log } = req.body;
  if (!logs[user_id]) logs[user_id] = [];
  const existing = logs[user_id].findIndex(l => l.habit_id === log.habit_id && l.date === log.date);
  if (existing >= 0) logs[user_id][existing] = log;
  else logs[user_id].push(log);
  res.json(log);
});

// --- Главная страница и SPA маршрутизация (ИСПРАВЛЕНО) ---
// Отдаём index.html для корневого маршрута
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// --- ЗАПУСК СЕРВЕРА ---
app.listen(PORT, () => {
  console.log(`✅ Сервер успешно запущен и работает на http://localhost:${PORT}`);
  console.log(`🎉 Ошибка '*' исправлена!`);
});
