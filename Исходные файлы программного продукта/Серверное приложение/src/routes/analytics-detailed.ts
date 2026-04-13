import express, { Request, Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { requirePermission } from '../middleware/permissions';
import { query } from '../database';

const router = express.Router();

// Детальная аналитика по действиям
router.get('/actions', authenticate, requirePermission('analytics.read'), async (req: AuthRequest, res: Response) => {
  try {
    const { startDate, endDate, actionType } = req.query;

    let sql = `
      SELECT 
        action_type,
        COUNT(*) as count,
        COUNT(DISTINCT user_id) as unique_users
      FROM user_activity
      WHERE 1=1
    `;
    const params: any[] = [];

    if (startDate) {
      sql += ' AND DATE(created_at) >= ?';
      params.push(startDate);
    }

    if (endDate) {
      sql += ' AND DATE(created_at) <= ?';
      params.push(endDate);
    }

    if (actionType) {
      sql += ' AND action_type = ?';
      params.push(actionType);
    }

    sql += ' GROUP BY action_type ORDER BY count DESC';

    const stats = await query(sql, params);
    res.json(stats);
  } catch (error: any) {
    console.error('Ошибка при получении аналитики действий:', error);
    res.status(500).json({ message: 'Ошибка сервера', error: error?.message });
  }
});

// Аналитика по просмотрам марок
router.get('/brands', authenticate, requirePermission('analytics.read'), async (req: AuthRequest, res: Response) => {
  try {
    // Получаем все записи с view_brand и парсим JSON вручную
    const allActivities = await query(`
      SELECT metadata, user_id
      FROM user_activity
      WHERE action_type = 'view_brand' AND metadata IS NOT NULL AND metadata != ''
    `);
    
    const brandStats: Record<string, { views: number; unique_users: Set<number> }> = {};
    
    allActivities.forEach((activity: any) => {
      try {
        const metadata = typeof activity.metadata === 'string' 
          ? JSON.parse(activity.metadata) 
          : activity.metadata;
        const brand = metadata?.brand;
        
        if (brand) {
          if (!brandStats[brand]) {
            brandStats[brand] = { views: 0, unique_users: new Set() };
          }
          brandStats[brand].views++;
          if (activity.user_id) {
            brandStats[brand].unique_users.add(activity.user_id);
          }
        }
      } catch (e) {
        // Пропускаем некорректные записи
      }
    });
    
    const stats = Object.entries(brandStats)
      .map(([brand, data]) => ({
        brand,
        views: data.views,
        unique_users: data.unique_users.size
      }))
      .sort((a, b) => b.views - a.views)
      .slice(0, 20);
    
    res.json(stats);
  } catch (error: any) {
    console.error('Ошибка при получении аналитики марок:', error);
    res.status(500).json({ message: 'Ошибка сервера', error: error?.message });
  }
});

// Аналитика по просмотрам моделей
router.get('/models', authenticate, requirePermission('analytics.read'), async (req: AuthRequest, res: Response) => {
  try {
    // Получаем все записи с view_model и парсим JSON вручную
    const allActivities = await query(`
      SELECT metadata, user_id
      FROM user_activity
      WHERE action_type = 'view_model' AND metadata IS NOT NULL AND metadata != ''
    `);
    
    const modelStats: Record<string, { views: number; unique_users: Set<number> }> = {};
    
    allActivities.forEach((activity: any) => {
      try {
        const metadata = typeof activity.metadata === 'string' 
          ? JSON.parse(activity.metadata) 
          : activity.metadata;
        const model = metadata?.model;
        
        if (model) {
          if (!modelStats[model]) {
            modelStats[model] = { views: 0, unique_users: new Set() };
          }
          modelStats[model].views++;
          if (activity.user_id) {
            modelStats[model].unique_users.add(activity.user_id);
          }
        }
      } catch (e) {
        // Пропускаем некорректные записи
      }
    });
    
    const stats = Object.entries(modelStats)
      .map(([model, data]) => ({
        model,
        views: data.views,
        unique_users: data.unique_users.size
      }))
      .sort((a, b) => b.views - a.views)
      .slice(0, 20);
    
    res.json(stats);
  } catch (error: any) {
    console.error('Ошибка при получении аналитики моделей:', error);
    res.status(500).json({ message: 'Ошибка сервера', error: error?.message });
  }
});

// Аналитика по объявлениям
router.get('/listings', authenticate, requirePermission('analytics.read'), async (req: AuthRequest, res: Response) => {
  try {
    const stats = await query(`
      SELECT 
        c.id as car_id,
        c.brand,
        c.model,
        COUNT(ua.id) as views,
        COUNT(DISTINCT ua.user_id) as unique_viewers
      FROM user_activity ua
      INNER JOIN cars c ON c.id = ua.entity_id
      WHERE ua.action_type = 'view_listing' AND ua.entity_id IS NOT NULL
      GROUP BY c.id
      ORDER BY views DESC
      LIMIT 50
    `);
    res.json(stats);
  } catch (error: any) {
    console.error('Ошибка при получении аналитики объявлений:', error);
    res.status(500).json({ message: 'Ошибка сервера', error: error?.message });
  }
});

// Аналитика по избранному
router.get('/favorites', authenticate, requirePermission('analytics.read'), async (req: AuthRequest, res: Response) => {
  try {
    const stats = await query(`
      SELECT 
        DATE(created_at) as date,
        COUNT(*) as favorites_added
      FROM user_activity
      WHERE action_type = 'add_to_favorites'
      GROUP BY DATE(created_at)
      ORDER BY date DESC
      LIMIT 30
    `);
    res.json(stats);
  } catch (error: any) {
    console.error('Ошибка при получении аналитики избранного:', error);
    res.status(500).json({ message: 'Ошибка сервера', error: error?.message });
  }
});

// Топ автомобилей по просмотрам с полной информацией
router.get('/top-cars', authenticate, requirePermission('analytics.read'), async (req: AuthRequest, res: Response) => {
  try {
    const { limit = 10 } = req.query;
    
    // JOIN с таблицей cars, чтобы получать только существующие автомобили
    let result = await query(`
      SELECT 
        c.id as car_id,
        c.brand,
        c.model,
        c.year,
        c.price,
        c.status,
        COUNT(ua.id) as views,
        COUNT(DISTINCT ua.user_id) as unique_viewers
      FROM user_activity ua
      INNER JOIN cars c ON c.id = ua.entity_id
      WHERE ua.entity_type = 'car' 
        AND ua.entity_id IS NOT NULL
        AND ua.action_type = 'view_listing'
      GROUP BY c.id
      ORDER BY views DESC
      LIMIT ?
    `, [Number(limit)]) || [];
    
    // Если нет просмотров, пробуем любую активность с автомобилями
    if (result.length === 0) {
      result = await query(`
        SELECT 
          c.id as car_id,
          c.brand,
          c.model,
          c.year,
          c.price,
          c.status,
          COUNT(ua.id) as views,
          COUNT(DISTINCT ua.user_id) as unique_viewers
        FROM user_activity ua
        INNER JOIN cars c ON c.id = ua.entity_id
        WHERE ua.entity_type = 'car' 
          AND ua.entity_id IS NOT NULL
          AND ua.action_type IN ('add_to_favorites', 'click_call', 'click_message', 'view_listing')
        GROUP BY c.id
        ORDER BY views DESC
        LIMIT ?
      `, [Number(limit)]) || [];
    }
    
    // Если вообще нет активности, показываем последние добавленные автомобили
    if (result.length === 0) {
      console.log('Нет активности с автомобилями, показываем последние автомобили');
      result = await query(`
        SELECT 
          id as car_id,
          brand,
          model,
          year,
          price,
          status,
          0 as views,
          0 as unique_viewers
        FROM cars
        WHERE status IN ('На продаже', 'available')
        ORDER BY created_at DESC
        LIMIT ?
      `, [Number(limit)]) || [];
    }
    
    // Нормализуем результат
    result = result.map((item: any) => ({
      car_id: item.car_id,
      brand: item.brand || 'Не указано',
      model: item.model || 'Не указано',
      year: item.year || null,
      price: item.price || 0,
      status: item.status || 'Не указан',
      views: item.views || 0,
      unique_viewers: item.unique_viewers || 0
    }));
    
    console.log('Результат топ автомобилей:', result.length, 'записей');
    res.json(result);
  } catch (error: any) {
    console.error('Ошибка при получении топ автомобилей:', error);
    console.error('Stack trace:', error.stack);
    res.status(500).json({ message: 'Ошибка сервера', error: error?.message });
  }
});

export default router;

