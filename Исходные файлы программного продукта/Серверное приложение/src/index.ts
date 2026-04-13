import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { initDatabase } from './database';
import authRoutes from './routes/auth';
import adminRoutes from './routes/admin';
import dashboardRoutes from './routes/dashboard';
import analyticsRoutes from './routes/analytics';
import analyticsDetailedRoutes from './routes/analytics-detailed';
import carsRoutes from './routes/cars';
import usersRoutes from './routes/users';
import activityRoutes from './routes/activity';
import profileRoutes from './routes/profile';
import personalizationRoutes from './routes/personalization';
import advancedAnalyticsRoutes from './routes/advanced-analytics';
import { upload } from './middleware/upload';

console.log('🚀 Запуск backend сервера...');
dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 5000;
console.log(`📌 Порт: ${PORT}`);

console.log('🔧 Настройка middleware...');
app.use(cors());
app.use(express.json());
// Статические файлы для изображений
const uploadsDir = path.join(__dirname, '../uploads');
app.use('/uploads', express.static(uploadsDir));
console.log('✅ Middleware настроен');

// Проверка multer
if (upload) {
  console.log('✅ Multer middleware доступен для загрузки файлов');
} else {
  console.warn('⚠️ Multer middleware НЕ доступен. Загрузка файлов будет недоступна.');
  console.warn('💡 Для установки выполните: cd backend && npm install multer @types/multer');
}

// Инициализация базы данных
console.log('💾 Инициализация базы данных...');
let dbInitialized = false;
let dbInitError: Error | null = null;
const startTime = Date.now();

// Запускаем инициализацию БД асинхронно
(async () => {
  try {
    await initDatabase();
    dbInitialized = true;
    console.log('✅ База данных готова к работе');
  } catch (err: any) {
    dbInitError = err;
    console.error('❌ Ошибка при инициализации базы данных:', err?.message || err);
  }
})();

// Middleware для проверки инициализации БД
app.use((req, res, next) => {
  // Health check всегда доступен
  if (req.path === '/api/health') {
    return next();
  }
  
  if (dbInitError) {
    return res.status(503).json({ 
      message: 'Ошибка инициализации базы данных',
      error: dbInitError.message
    });
  }
  
  // Даем 15 секунд на инициализацию
  if (!dbInitialized && Date.now() - startTime < 15000) {
    return res.status(503).json({ 
      message: 'База данных еще инициализируется, подождите...',
      status: 'initializing'
    });
  }
  
  next();
});

// Routes
console.log('🛣️  Настройка маршрутов...');
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/analytics-detailed', analyticsDetailedRoutes);
app.use('/api/cars', carsRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/activity', activityRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/personalization', personalizationRoutes);
app.use('/api/advanced-analytics', advancedAnalyticsRoutes);

// Корневой маршрут
app.get('/', (req, res) => {
  res.json({ 
    message: 'ВРУМ.RU API Server',
    version: '1.0.0',
    status: 'running',
    endpoints: {
      health: '/api/health',
      auth: '/api/auth',
      dashboard: '/api/dashboard',
      analytics: '/api/analytics',
      cars: '/api/cars',
      users: '/api/users',
      activity: '/api/activity',
      profile: '/api/profile',
      personalization: '/api/personalization',
      advancedAnalytics: '/api/advanced-analytics',
      seed: '/api/seed (POST, dev only)'
    },
    docs: 'API documentation available at /api/health'
  });
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'ВРУМ.RU Аналитика API работает' });
});

// Endpoint для заполнения тестовыми данными (только для разработки)
if (process.env.NODE_ENV !== 'production') {
  // GET - информация об эндпоинте
  app.get('/api/seed', (req, res) => {
    res.json({ 
      message: 'Эндпоинт для заполнения базы данных тестовыми данными',
      method: 'POST',
      usage: {
        description: 'Отправьте POST запрос с телом {"force": true} для принудительного заполнения',
        example: 'curl -X POST http://localhost:5000/api/seed -H "Content-Type: application/json" -d \'{"force": true}\'',
        body: {
          force: 'boolean (optional) - если true, перезапишет существующие данные'
        }
      },
      note: 'Доступен только в режиме разработки (NODE_ENV !== production)'
    });
  });

  // POST - выполнение заполнения
  app.post('/api/seed', async (req, res) => {
    try {
      const { seedDatabase } = await import('./utils/seedData');
      const { force } = req.body || {};
      await seedDatabase(force);
      res.json({ message: 'База данных заполнена тестовыми данными' });
    } catch (error: any) {
      res.status(500).json({ message: 'Ошибка при заполнении', error: error.message });
    }
  });
} else {
  // В production режиме показываем, что эндпоинт недоступен
  app.all('/api/seed', (req, res) => {
    res.status(403).json({ 
      message: 'Эндпоинт /api/seed недоступен в production режиме',
      note: 'Используйте скрипт seed.ts для заполнения данных в production'
    });
  });
}

console.log('🎯 Запуск сервера на порту', PORT);

const startServer = (port: number) => {
  const server = app.listen(port, () => {
    console.log(`🚀 Сервер запущен на порту ${port}`);
    console.log(`📡 API доступен по адресу: http://localhost:${port}`);
    console.log(`💚 Health check: http://localhost:${port}/api/health`);
  });

  server.on('error', (err: any) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`❌ Порт ${port} уже занят!`);
      console.log(`🔄 Попытка использовать порт ${port + 1}...`);
      // Пробуем следующий порт
      if (port < 5010) {
        startServer(port + 1);
      } else {
        console.error('❌ Не удалось найти свободный порт. Остановите процесс, использующий порт 5000-5010');
        console.error('💡 Для Windows используйте: netstat -ano | findstr :5000');
        console.error('💡 Затем завершите процесс: taskkill /PID <PID> /F');
        process.exit(1);
      }
    } else {
      console.error('❌ Ошибка при запуске сервера:', err);
      console.error('Детали ошибки:', err.message);
      process.exit(1);
    }
  });
};

startServer(PORT);

// Обработка необработанных ошибок
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (error) => {
  console.error('⚠️ Uncaught Exception:', error);
  // Не останавливаем процесс в development
  if (process.env.NODE_ENV === 'production') {
    process.exit(1);
  }
});

