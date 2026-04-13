import express, { Request, Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { requirePermission } from '../middleware/permissions';
import { query, queryOne } from '../database';

const router = express.Router();

// Конверсия: просмотры -> избранное -> звонки
router.get('/conversion', authenticate, requirePermission('advanced-analytics.read'), async (req: AuthRequest, res: Response) => {
  try {
    const { startDate, endDate } = req.query;
    
    let dateFilter = '';
    const params: any[] = [];
    
    if (startDate && endDate) {
      dateFilter = 'AND DATE(created_at) BETWEEN ? AND ?';
      params.push(startDate, endDate);
    } else {
      dateFilter = "AND created_at >= datetime('now', '-30 days')";
    }
    
    // Просмотры объявлений
    const views = await queryOne(`
      SELECT COUNT(*) as count
      FROM user_activity
      WHERE action_type = 'view_listing' ${dateFilter}
    `, params) || { count: 0 };
    
    // Добавления в избранное
    const favorites = await queryOne(`
      SELECT COUNT(*) as count
      FROM user_activity
      WHERE action_type = 'add_to_favorites' ${dateFilter}
    `, params) || { count: 0 };
    
    // Звонки
    const calls = await queryOne(`
      SELECT COUNT(*) as count
      FROM user_activity
      WHERE action_type = 'click_call' ${dateFilter}
    `, params) || { count: 0 };
    
    const viewsCount = Number(views.count) || 0;
    const favoritesCount = Number(favorites.count) || 0;
    const callsCount = Number(calls.count) || 0;
    
    const conversionToFavorites = viewsCount > 0 
      ? ((favoritesCount / viewsCount) * 100).toFixed(2) 
      : '0.00';
    
    const conversionToCalls = favoritesCount > 0 
      ? ((callsCount / favoritesCount) * 100).toFixed(2) 
      : '0.00';
    
    const overallConversion = viewsCount > 0 
      ? ((callsCount / viewsCount) * 100).toFixed(2) 
      : '0.00';
    
    res.json({
      views: viewsCount,
      favorites: favoritesCount,
      calls: callsCount,
      conversionToFavorites: parseFloat(conversionToFavorites),
      conversionToCalls: parseFloat(conversionToCalls),
      overallConversion: parseFloat(overallConversion),
    });
  } catch (error: any) {
    console.error('Ошибка при получении конверсии:', error);
    res.status(500).json({ message: 'Ошибка сервера', error: error?.message });
  }
});

// Время на сайте и глубина просмотра
router.get('/engagement', authenticate, requirePermission('advanced-analytics.read'), async (req: AuthRequest, res: Response) => {
  try {
    const { startDate, endDate } = req.query;
    
    let dateFilter = '';
    const params: any[] = [];
    
    if (startDate && endDate) {
      dateFilter = 'AND DATE(created_at) BETWEEN ? AND ?';
      params.push(startDate, endDate);
    } else {
      dateFilter = "AND created_at >= datetime('now', '-30 days')";
    }
    
    // Среднее количество действий на пользователя
    const avgActions = await queryOne(`
      SELECT 
        AVG(action_count) as avg_actions,
        MAX(action_count) as max_actions,
        MIN(action_count) as min_actions
      FROM (
        SELECT user_id, COUNT(*) as action_count
        FROM user_activity
        WHERE user_id IS NOT NULL ${dateFilter}
        GROUP BY user_id
      ) user_stats
    `, params) || { avg_actions: 0, max_actions: 0, min_actions: 0 };
    
    // Уникальные пользователи
    const uniqueUsers = await queryOne(`
      SELECT COUNT(DISTINCT user_id) as count
      FROM user_activity
      WHERE user_id IS NOT NULL ${dateFilter}
    `, params) || { count: 0 };
    
    // Пользователи с высокой активностью (более 10 действий)
    const highActivityUsers = await queryOne(`
      SELECT COUNT(*) as count
      FROM (
        SELECT user_id, COUNT(*) as action_count
        FROM user_activity
        WHERE user_id IS NOT NULL ${dateFilter}
        GROUP BY user_id
        HAVING action_count >= 10
      ) active_users
    `, params) || { count: 0 };
    
    res.json({
      uniqueUsers: Number(uniqueUsers.count) || 0,
      avgActionsPerUser: parseFloat((avgActions.avg_actions || 0).toFixed(2)),
      maxActions: Number(avgActions.max_actions) || 0,
      minActions: Number(avgActions.min_actions) || 0,
      highActivityUsers: Number(highActivityUsers.count) || 0,
    });
  } catch (error: any) {
    console.error('Ошибка при получении вовлеченности:', error);
    res.status(500).json({ message: 'Ошибка сервера', error: error?.message });
  }
});

// Топ автомобилей по продажам (по количеству просмотров и действий)
router.get('/top-selling', authenticate, requirePermission('advanced-analytics.read'), async (req: AuthRequest, res: Response) => {
  try {
    const { limit = 10 } = req.query;
    
    const topCars = await query(`
      SELECT 
        c.id,
        c.brand,
        c.model,
        c.year,
        c.price,
        c.status,
        COUNT(DISTINCT ua.user_id) as unique_viewers,
        COUNT(CASE WHEN ua.action_type = 'view_listing' THEN 1 END) as views,
        COUNT(CASE WHEN ua.action_type = 'add_to_favorites' THEN 1 END) as favorites,
        COUNT(CASE WHEN ua.action_type = 'click_call' THEN 1 END) as calls
      FROM cars c
      LEFT JOIN user_activity ua ON ua.entity_type = 'car' AND ua.entity_id = c.id
      WHERE c.status IN ('На продаже', 'available')
      GROUP BY c.id, c.brand, c.model, c.year, c.price, c.status
      ORDER BY views DESC, favorites DESC, calls DESC
      LIMIT ?
    `, [limit]) || [];
    
    res.json(topCars);
  } catch (error: any) {
    console.error('Ошибка при получении топ автомобилей:', error);
    res.status(500).json({ message: 'Ошибка сервера', error: error?.message });
  }
});

// Аналитика по времени суток
router.get('/time-analysis', authenticate, requirePermission('advanced-analytics.read'), async (req: AuthRequest, res: Response) => {
  try {
    const activityByHour = await query(`
      SELECT 
        CAST(strftime('%H', created_at) AS INTEGER) as hour,
        COUNT(*) as count
      FROM user_activity
      WHERE created_at >= datetime('now', '-30 days')
      GROUP BY hour
      ORDER BY hour
    `) || [];
    
    res.json(activityByHour);
  } catch (error: any) {
    console.error('Ошибка при получении анализа по времени:', error);
    res.status(500).json({ message: 'Ошибка сервера', error: error?.message });
  }
});

// Тренды и прогнозы
router.get('/trends', authenticate, requirePermission('advanced-analytics.read'), async (req: AuthRequest, res: Response) => {
  try {
    // Тренд активности за последние 7 дней
    const activityTrend = await query(`
      SELECT 
        DATE(created_at) as date,
        COUNT(*) as count
      FROM user_activity
      WHERE created_at >= datetime('now', '-7 days')
      GROUP BY DATE(created_at)
      ORDER BY date ASC
    `) || [];
    
    // Тренд новых пользователей
    const usersTrend = await query(`
      SELECT 
        DATE(created_at) as date,
        COUNT(*) as count
      FROM users
      WHERE created_at >= datetime('now', '-7 days')
      GROUP BY DATE(created_at)
      ORDER BY date ASC
    `) || [];
    
    // Тренд новых автомобилей
    const carsTrend = await query(`
      SELECT 
        DATE(created_at) as date,
        COUNT(*) as count
      FROM cars
      WHERE created_at >= datetime('now', '-7 days')
      GROUP BY DATE(created_at)
      ORDER BY date ASC
    `) || [];
    
    res.json({
      activityTrend,
      usersTrend,
      carsTrend,
    });
  } catch (error: any) {
    console.error('Ошибка при получении трендов:', error);
    res.status(500).json({ message: 'Ошибка сервера', error: error?.message });
  }
});

export default router;

