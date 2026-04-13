import express, { Request, Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { requirePermission } from '../middleware/permissions';
import { query } from '../database';

const router = express.Router();

router.get('/overview', authenticate, requirePermission('analytics.read'), async (req: AuthRequest, res: Response) => {
  try {
    console.log('Запрос к /analytics/overview');
    
    let activityByDay: any[] = [];
    let popularActions: any[] = [];
    let newUsersByDay: any[] = [];
    
    // Активность пользователей по дням
    try {
      activityByDay = await query(`
        SELECT 
          DATE(created_at) as date,
          COUNT(*) as count
        FROM user_activity
        WHERE created_at >= datetime('now', '-30 days')
        GROUP BY DATE(created_at)
        ORDER BY date ASC
      `) || [];
      console.log('activityByDay:', activityByDay.length, 'записей');
    } catch (e: any) {
      console.error('Ошибка при получении activityByDay:', e.message);
    }

    // Популярные действия
    try {
      const rawActions = await query(`
        SELECT 
          COALESCE(action, action_type, 'unknown') as action,
          action_type,
          COUNT(*) as count
        FROM user_activity
        WHERE created_at >= datetime('now', '-30 days')
        GROUP BY COALESCE(action, action_type, 'unknown'), action_type
        ORDER BY count DESC
        LIMIT 10
      `) || [];
      
      // Нормализуем действия на русский язык
      const actionLabels: Record<string, string> = {
        'view_listing': 'Просмотр объявления',
        'add_to_favorites': 'Добавлено в избранное',
        'remove_from_favorites': 'Удалено из избранного',
        'click_call': 'Клик на "Позвонить"',
        'click_message': 'Клик на "Написать"',
        'view_brand': 'Просмотр марки',
        'view_model': 'Просмотр модели',
        'view_year': 'Просмотр года',
        'view_generation': 'Просмотр поколения',
        'view_profile': 'Просмотр профиля',
        'search': 'Поиск',
        'filter': 'Применение фильтра',
        'unknown': 'Другое',
      };
      
      popularActions = rawActions.map((item: any) => {
        // Если action уже на русском (содержит кириллицу), используем его
        if (item.action && /[а-яё]/i.test(item.action)) {
          return { action: item.action, count: item.count };
        }
        // Иначе переводим action_type
        const translated = actionLabels[item.action_type || item.action] || item.action || 'Другое';
        return { action: translated, count: item.count };
      });
      
      console.log('popularActions:', popularActions.length, 'записей');
    } catch (e: any) {
      console.error('Ошибка при получении popularActions:', e.message);
    }

    // Новые пользователи по дням
    try {
      newUsersByDay = await query(`
        SELECT 
          DATE(created_at) as date,
          COUNT(*) as count
        FROM users
        WHERE created_at >= datetime('now', '-30 days')
        GROUP BY DATE(created_at)
        ORDER BY date ASC
      `) || [];
      console.log('newUsersByDay:', newUsersByDay.length, 'записей');
    } catch (e: any) {
      console.error('Ошибка при получении newUsersByDay:', e.message);
    }

    const result = {
      activityByDay: activityByDay,
      popularActions: popularActions,
      newUsersByDay: newUsersByDay,
    };
    
    console.log('Отправка результата аналитики');
    res.json(result);
  } catch (error: any) {
    console.error('Критическая ошибка при получении аналитики:', error);
    console.error('Stack trace:', error.stack);
    res.status(500).json({ 
      message: 'Ошибка сервера', 
      error: error?.message,
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

export default router;

