const express = require('express');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 4000;

// Создаём клиент Supabase
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

app.use(express.json());
app.use(express.static('public'));

// Хранилище для данных (пока локальное, потом перенесём в Supabase)
let plans = {};
let habits = {};
let moods = {};
let logs = {};

// ============ АВТОРИЗАЦИЯ ЧЕРЕЗ SUPABASE ============

// РЕГИСТРАЦИЯ - пользователь сохраняется в Supabase Auth и в таблицу profiles
app.post('/api/auth/register', async (req, res) => {
  const { email, password, username } = req.body;
  
  try {
    // 1. Регистрируем пользователя в Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          username: username || email.split('@')[0]
        }
      }
    });
    
    if (authError) throw authError;
    
    // 2. Проверяем, создался ли профиль автоматически (через триггер)
    // Если нет, создаём вручную
    if (authData.user) {
      const { data: existingProfile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authData.user.id)
        .single();
      
      if (!existingProfile) {
        // Создаём профиль вручную
        await supabase
          .from('profiles')
          .insert([{
            id: authData.user.id,
            username: username || email.split('@')[0],
            email: email,
            avatar: '🌸',
            created_at: new Date().toISOString()
          }]);
      }
    }
    
    res.json({ user: authData.user });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// ВХОД
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    });
    
    if (error) throw error;
    
    // Получаем профиль пользователя
    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .single();
    
    res.json({ 
      session: data.session, 
      user: { ...data.user, profile }
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// ПОЛУЧИТЬ ПРОФИЛЬ
app.get('/api/auth/profile/:userId', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', req.params.userId)
      .single();
    
    if (error) throw error;
    res.json(data);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// ОБНОВИТЬ ПРОФИЛЬ
app.put('/api/auth/profile/:userId', async (req, res) => {
  const { username, avatar, bio, theme } = req.body;
  
  try {
    const { data, error } = await supabase
      .from('profiles')
      .update({ 
        username, 
        avatar, 
        bio, 
        theme,
        updated_at: new Date().toISOString()
      })
      .eq('id', req.params.userId)
      .select();
    
    if (error) throw error;
    res.json(data[0]);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// ============ ДАННЫЕ ПОЛЬЗОВАТЕЛЕЙ (пока локально) ============

app.get('/api/data/plans/:userId', (req, res) => {
  res.json(plans[req.params.userId] || []);
});

app.post('/api/data/plans', (req, res) => {
  const { user_id, ...plan } = req.body;
  if (!plans[user_id]) plans[user_id] = [];
  plans[user_id].push(plan);
  res.json(plan);
});

app.put('/api/data/plans/:id', (req, res) => {
  res.json(req.body);
});

app.delete('/api/data/plans/:id', (req, res) => {
  res.json({ success: true });
});

app.get('/api/data/habits/:userId', (req, res) => {
  res.json(habits[req.params.userId] || []);
});

app.post('/api/data/habits', (req, res) => {
  const { user_id, ...habit } = req.body;
  if (!habits[user_id]) habits[user_id] = [];
  habits[user_id].push(habit);
  res.json(habit);
});

app.delete('/api/data/habits/:id', (req, res) => {
  res.json({ success: true });
});

app.get('/api/data/moods/:userId', (req, res) => {
  res.json(moods[req.params.userId] || []);
});

app.post('/api/data/moods', (req, res) => {
  const { user_id, ...mood } = req.body;
  if (!moods[user_id]) moods[user_id] = [];
  const existing = moods[user_id].findIndex(m => m.date === mood.date);
  if (existing >= 0) {
    moods[user_id][existing] = mood;
  } else {
    moods[user_id].push(mood);
  }
  res.json(mood);
});

app.get('/api/data/habit-logs/:userId', (req, res) => {
  res.json(logs[req.params.userId] || []);
});

app.post('/api/data/habit-logs', (req, res) => {
  const { user_id, ...log } = req.body;
  if (!logs[user_id]) logs[user_id] = [];
  const existing = logs[user_id].findIndex(l => l.habit_id === log.habit_id && l.date === log.date);
  if (existing >= 0) {
    logs[user_id][existing] = log;
  } else {
    logs[user_id].push(log);
  }
  res.json(log);
});

// ЗДОРОВЬЕ
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ГЛАВНАЯ СТРАНИЦА (SPA)
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ЗАПУСК
app.listen(PORT, () => {
  console.log(`✅ Сервер с Supabase запущен на http://localhost:${PORT}`);
  console.log(`📦 Подключено к: ${process.env.SUPABASE_URL}`);
});
