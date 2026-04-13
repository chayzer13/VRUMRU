import express, { Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { requirePermission } from '../middleware/permissions';
import { query, queryOne, getDb } from '../database';

const router = express.Router();

router.get('/stats', authenticate, requirePermission('dashboard.read'), async (req: AuthRequest, res: Response) => {
  try {
    console.log('Запрос к /dashboard/stats от пользователя:', req.adminId);
    
    // Проверяем, что база данных доступна
    const db = getDb();
    if (!db) {
      throw new Error('База данных не инициализирована');
    }
    
    // Безопасные запросы с обработкой ошибок
    let totalUsers = { count: 0 };
    let totalCars = { count: 0 };
    let availableCarsResult = { count: 0 };
    let totalActivityResult = { count: 0 };
    let recentUsers = { count: 0 };
    let recentCars = { count: 0 };
    let soldCars = { count: 0 };
    let moderationCars = { count: 0 };
    let recentActivity = { count: 0 };
    
    try {
      totalUsers = await queryOne('SELECT COUNT(*) as count FROM users') || { count: 0 };
      console.log('totalUsers:', totalUsers.count);
    } catch (e: any) {
      console.error('Ошибка при получении totalUsers:', e.message);
    }
    
    try {
      totalCars = await queryOne('SELECT COUNT(*) as count FROM cars') || { count: 0 };
      console.log('totalCars:', totalCars.count);
    } catch (e: any) {
      console.error('Ошибка при получении totalCars:', e.message);
    }
    
    try {
      // Подсчет автомобилей по статусам (поддержка старых и новых значений)
      availableCarsResult = await queryOne(
        "SELECT COUNT(*) as count FROM cars WHERE status IN ('На продаже', 'available')"
      ) || { count: 0 };
      console.log('availableCars:', availableCarsResult.count);
    } catch (e: any) {
      console.error('Ошибка при получении availableCars:', e.message);
    }
    
    try {
      soldCars = await queryOne(
        "SELECT COUNT(*) as count FROM cars WHERE status IN ('Продано', 'sold')"
      ) || { count: 0 };
      console.log('soldCars:', soldCars.count);
    } catch (e: any) {
      console.error('Ошибка при получении soldCars:', e.message);
    }
    
    try {
      moderationCars = await queryOne(
        "SELECT COUNT(*) as count FROM cars WHERE status IN ('На модерации', 'reserved')"
      ) || { count: 0 };
      console.log('moderationCars:', moderationCars.count);
    } catch (e: any) {
      console.error('Ошибка при получении moderationCars:', e.message);
    }
    
    try {
      totalActivityResult = await queryOne('SELECT COUNT(*) as count FROM user_activity') || { count: 0 };
      console.log('totalActivity:', totalActivityResult.count);
    } catch (e: any) {
      console.error('Ошибка при получении totalActivity:', e.message);
    }
    
    try {
      recentActivity = await queryOne(
        "SELECT COUNT(*) as count FROM user_activity WHERE created_at >= datetime('now', '-7 days')"
      ) || { count: 0 };
      console.log('recentActivity:', recentActivity.count);
    } catch (e: any) {
      console.error('Ошибка при получении recentActivity:', e.message);
    }

    // Статистика за последние 7 дней
    try {
      recentUsers = await queryOne(
        "SELECT COUNT(*) as count FROM users WHERE created_at >= datetime('now', '-7 days')"
      ) || { count: 0 };
      console.log('recentUsers:', recentUsers.count);
    } catch (e: any) {
      console.error('Ошибка при получении recentUsers:', e.message);
    }
    
    try {
      recentCars = await queryOne(
        "SELECT COUNT(*) as count FROM cars WHERE created_at >= datetime('now', '-7 days')"
      ) || { count: 0 };
      console.log('recentCars:', recentCars.count);
    } catch (e: any) {
      console.error('Ошибка при получении recentCars:', e.message);
    }

    const result = {
      totalUsers: Number(totalUsers?.count) || 0,
      totalCars: Number(totalCars?.count) || 0,
      availableCars: Number(availableCarsResult?.count) || 0,
      soldCars: Number(soldCars?.count) || 0,
      moderationCars: Number(moderationCars?.count) || 0,
      totalActivity: Number(totalActivityResult?.count) || 0,
      recentActivity: Number(recentActivity?.count) || 0,
      recentUsers: Number(recentUsers?.count) || 0,
      recentCars: Number(recentCars?.count) || 0,
    };
    
    console.log('Отправка результата:', result);
    res.json(result);
  } catch (error: any) {
    console.error('Критическая ошибка при получении статистики:', error);
    console.error('Stack trace:', error.stack);
    res.status(500).json({ 
      message: 'Ошибка сервера',
      error: error?.message || 'Неизвестная ошибка',
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

export default router;

