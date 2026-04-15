import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;

// Создаём клиент Supabase
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

app.use(express.json());
app.use(express.static('public'));

// ============ АВТОРИЗАЦИЯ ЧЕРЕЗ SUPABASE ============

// Регистрация пользователя
app.post('/api/auth/register', async (req, res) => {
  const { email, password, username } = req.body;
  
  try {
    // Регистрируем пользователя в Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          username: username || email.split('@')[0],
          created_at: new Date().toISOString()
        }
      }
    });
    
    if (authError) {
      return res.status(400).json({ error: authError.message });
    }
    
    // Создаём профиль пользователя в таблице profiles
    if (authData.user) {
      const { error: profileError } = await supabase
        .from('profiles')
        .insert([
          {
            id: authData.user.id,
            username: username || email.split('@')[0],
            email: email,
            avatar: '🌸',
            created_at: new Date().toISOString(),
            theme: 'light'
          }
        ]);
      
      if (profileError) {
        console.log('Profile error:', profileError);
        // Не возвращаем ошибку, так как пользователь уже создан
      }
    }
    
    res.json({ user: authData.user });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Вход пользователя
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    });
    
    if (error) {
      return res.status(400).json({ error: error.message });
    }
    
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
    res.status(500).json({ error: error.message });
  }
});

// Получение профиля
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

// Обновление профиля
app.put('/api/auth/profile/:userId', async (req, res) => {
  const { username, avatar, bio, theme } = req.body;
  
  try {
    const { data, error } = await supabase
      .from('profiles')
      .update({ username, avatar, bio, theme, updated_at: new Date().toISOString() })
      .eq('id', req.params.userId)
      .select();
    
    if (error) throw error;
    res.json(data[0]);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// ============ ДАННЫЕ ПОЛЬЗОВАТЕЛЕЙ (TABLES) ============

// Планы
app.get('/api/data/plans/:userId', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('plans')
      .select('*')
      .eq('user_id', req.params.userId)
      .order('date', { ascending: false });
    
    if (error) throw error;
    res.json(data || []);
  } catch (error) {
    res.json([]);
  }
});

app.post('/api/data/plans', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('plans')
      .insert([req.body])
      .select();
    
    if (error) throw error;
    res.json(data[0]);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.put('/api/data/plans/:id', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('plans')
      .update(req.body)
      .eq('id', req.params.id)
      .select();
    
    if (error) throw error;
    res.json(data[0]);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.delete('/api/data/plans/:id', async (req, res) => {
  try {
    const { error } = await supabase
      .from('plans')
      .delete()
      .eq('id', req.params.id);
    
    if (error) throw error;
    res.json({ success: true });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Привычки
app.get('/api/data/habits/:userId', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('habits')
      .select('*')
      .eq('user_id', req.params.userId);
    
    if (error) throw error;
    res.json(data || []);
  } catch (error) {
    res.json([]);
  }
});

app.post('/api/data/habits', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('habits')
      .insert([req.body])
      .select();
    
    if (error) throw error;
    res.json(data[0]);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.delete('/api/data/habits/:id', async (req, res) => {
  try {
    const { error } = await supabase
      .from('habits')
      .delete()
      .eq('id', req.params.id);
    
    if (error) throw error;
    res.json({ success: true });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Настроение
app.get('/api/data/moods/:userId', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('moods')
      .select('*')
      .eq('user_id', req.params.userId)
      .order('date', { ascending: false });
    
    if (error) throw error;
    res.json(data || []);
  } catch (error) {
    res.json([]);
  }
});

app.post('/api/data/moods', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('moods')
      .upsert([req.body], { onConflict: 'user_id,date' })
      .select();
    
    if (error) throw error;
    res.json(data[0]);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Логи привычек
app.get('/api/data/habit-logs/:userId', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('habit_logs')
      .select('*')
      .eq('user_id', req.params.userId);
    
    if (error) throw error;
    res.json(data || []);
  } catch (error) {
    res.json([]);
  }
});

app.post('/api/data/habit-logs', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('habit_logs')
      .upsert([req.body], { onConflict: 'user_id,habit_id,date' })
      .select();
    
    if (error) throw error;
    res.json(data[0]);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`✅ Сервер с Supabase запущен на http://localhost:${PORT}`);
  console.log(`📦 База данных: ${process.env.SUPABASE_URL}`);
});
