import express, { Request, Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { requirePermission } from '../middleware/permissions';
import { query, queryOne } from '../database';

const router = express.Router();

// Получить рекомендации для пользователя на основе его активности
router.get('/recommendations/:userId', authenticate, requirePermission('personalization.read'), async (req: AuthRequest, res: Response) => {
  try {
    const { userId } = req.params;
    
    // Получаем предпочтения пользователя из активности
    const userActivity = await query(`
      SELECT 
        action_type,
        metadata,
        entity_id,
        entity_type
      FROM user_activity
      WHERE user_id = ? 
        AND action_type IN ('view_brand', 'view_model', 'view_listing', 'add_to_favorites')
      ORDER BY created_at DESC
      LIMIT 50
    `, [userId]) || [];
    
    // Анализируем предпочтения
    const brandPreferences: Record<string, number> = {};
    const modelPreferences: Record<string, number> = {};
    const priceRange = { min: Infinity, max: 0 };
    const viewedCarIds = new Set<number>();
    
    userActivity.forEach((activity: any) => {
      try {
        const metadata = typeof activity.metadata === 'string' 
          ? JSON.parse(activity.metadata) 
          : activity.metadata;
        
        if (activity.action_type === 'view_brand' && metadata?.brand) {
          brandPreferences[metadata.brand] = (brandPreferences[metadata.brand] || 0) + 1;
        }
        
        if (activity.action_type === 'view_model' && metadata?.model) {
          modelPreferences[metadata.model] = (modelPreferences[metadata.model] || 0) + 1;
        }
        
        if (activity.entity_type === 'car' && activity.entity_id) {
          viewedCarIds.add(activity.entity_id);
        }
      } catch (e) {
        // Пропускаем некорректные записи
      }
    });
    
    // Получаем топ предпочтения
    const topBrands = Object.entries(brandPreferences)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 3)
      .map(([brand]) => brand);
    
    const topModels = Object.entries(modelPreferences)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 3)
      .map(([model]) => model);
    
    // Формируем SQL запрос для рекомендаций
    let sql = `
      SELECT c.*, 
        u.name as seller_name,
        u.email as seller_email,
        u.phone as seller_phone
      FROM cars c
      LEFT JOIN users u ON c.seller_id = u.id
      WHERE c.status = 'На продаже'
    `;
    const params: any[] = [];
    
    if (topBrands.length > 0) {
      sql += ` AND c.brand IN (${topBrands.map(() => '?').join(',')})`;
      params.push(...topBrands);
    }
    
    if (topModels.length > 0) {
      sql += ` AND c.model IN (${topModels.map(() => '?').join(',')})`;
      params.push(...topModels);
    }
    
    // Исключаем уже просмотренные автомобили
    if (viewedCarIds.size > 0) {
      sql += ` AND c.id NOT IN (${Array.from(viewedCarIds).map(() => '?').join(',')})`;
      params.push(...Array.from(viewedCarIds));
    }
    
    sql += ` ORDER BY c.created_at DESC LIMIT 10`;
    
    const recommendations = await query(sql, params) || [];
    
    res.json({
      recommendations,
      preferences: {
        topBrands,
        topModels,
        viewedCars: viewedCarIds.size
      }
    });
  } catch (error: any) {
    console.error('Ошибка при получении рекомендаций:', error);
    res.status(500).json({ message: 'Ошибка сервера', error: error?.message });
  }
});

// Получить персонализированные предложения для всех пользователей
router.get('/suggestions', authenticate, requirePermission('personalization.read'), async (req: AuthRequest, res: Response) => {
  try {
    // Получаем пользователей с активностью
    const activeUsers = await query(`
      SELECT DISTINCT u.id, u.name, u.email, u.phone
      FROM users u
      INNER JOIN user_activity ua ON u.id = ua.user_id
      WHERE ua.created_at >= datetime('now', '-30 days')
      LIMIT 20
    `) || [];
    
    const suggestions = await Promise.all(
      activeUsers.map(async (user: any) => {
        const activity = await query(`
          SELECT COUNT(*) as activity_count
          FROM user_activity
          WHERE user_id = ? AND created_at >= datetime('now', '-7 days')
        `, [user.id]);
        
        const favorites = await query(`
          SELECT COUNT(*) as favorites_count
          FROM user_activity
          WHERE user_id = ? AND action_type = 'add_to_favorites'
        `, [user.id]);
        
        return {
          user,
          activityCount: activity?.[0]?.activity_count || 0,
          favoritesCount: favorites?.[0]?.favorites_count || 0,
        };
      })
    );
    
    res.json(suggestions);
  } catch (error: any) {
    console.error('Ошибка при получении предложений:', error);
    res.status(500).json({ message: 'Ошибка сервера', error: error?.message });
  }
});

// Получить сегментацию пользователей
router.get('/segmentation', authenticate, requirePermission('personalization.read'), async (req: AuthRequest, res: Response) => {
  try {
    // Сегментация по активности
    const segments = await query(`
      SELECT 
        CASE 
          WHEN activity_count >= 20 THEN 'Высокая активность'
          WHEN activity_count >= 10 THEN 'Средняя активность'
          WHEN activity_count >= 1 THEN 'Низкая активность'
          ELSE 'Неактивные'
        END as segment,
        COUNT(*) as user_count
      FROM (
        SELECT 
          u.id,
          COUNT(ua.id) as activity_count
        FROM users u
        LEFT JOIN user_activity ua ON u.id = ua.user_id 
          AND ua.created_at >= datetime('now', '-30 days')
        GROUP BY u.id
      ) user_activity
      GROUP BY segment
    `) || [];
    
    // Сегментация по ролям
    const roleSegments = await query(`
      SELECT 
        CASE 
          WHEN roles LIKE '%buyer%' AND roles LIKE '%private_seller%' THEN 'Покупатель и продавец'
          WHEN roles LIKE '%buyer%' THEN 'Покупатель'
          WHEN roles LIKE '%private_seller%' THEN 'Частный продавец'
          WHEN roles LIKE '%dealership%' OR roles LIKE '%car_dealership%' THEN 'Автодилер'
          ELSE 'Не определено'
        END as role_segment,
        COUNT(*) as user_count
      FROM users
      GROUP BY role_segment
    `) || [];
    
    res.json({
      activitySegments: segments,
      roleSegments,
    });
  } catch (error: any) {
    console.error('Ошибка при получении сегментации:', error);
    res.status(500).json({ message: 'Ошибка сервера', error: error?.message });
  }
});

export default router;

