import express, { Request, Response } from 'express';
import { authenticate } from '../middleware/auth';
import { query, queryOne, run } from '../database';

const router = express.Router();

// Получить всю активность
router.get('/', authenticate, async (req: Request, res: Response) => {
  try {
    const { page = 1, limit = 50, userId, action_type, entity_type, date_from, date_to } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    let sql = `
      SELECT 
        ua.*,
        u.name as user_name,
        u.email as user_email
      FROM user_activity ua
      LEFT JOIN users u ON ua.user_id = u.id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (userId) {
      sql += ' AND ua.user_id = ?';
      params.push(userId);
    }

    if (action_type) {
      sql += ' AND ua.action_type = ?';
      params.push(action_type);
    }

    if (entity_type) {
      sql += ' AND ua.entity_type = ?';
      params.push(entity_type);
    }

    if (date_from) {
      sql += ' AND DATE(ua.created_at) >= ?';
      params.push(date_from);
    }

    if (date_to) {
      sql += ' AND DATE(ua.created_at) <= ?';
      params.push(date_to);
    }

    sql += ' ORDER BY ua.created_at DESC LIMIT ? OFFSET ?';
    params.push(Number(limit), offset);

    const rawActivities = await query(sql, params);
    const total = await queryOne('SELECT COUNT(*) as count FROM user_activity');
    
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
      'other': 'Другое',
    };
    
    // Переводы английских значений действий
    const englishActionTranslations: Record<string, string> = {
      'View listing': 'Просмотр объявления',
      'Add to favorites': 'Добавлено в избранное',
      'Remove from favorites': 'Удалено из избранного',
      'Click call': 'Клик на "Позвонить"',
      'Click message': 'Клик на "Написать"',
      'View brand': 'Просмотр марки',
      'View model': 'Просмотр модели',
      'View year': 'Просмотр года',
      'View generation': 'Просмотр поколения',
      'View profile': 'Просмотр профиля',
      'Search': 'Поиск',
      'Filter': 'Применение фильтра',
      'Other': 'Другое',
    };
    
    const activities = (rawActivities || []).map((activity: any) => {
      // Если action уже на русском (содержит кириллицу), оставляем как есть
      if (activity.action && /[а-яё]/i.test(activity.action)) {
        // Но все равно проверяем action_type для перевода
        if (activity.action_type && actionLabels[activity.action_type]) {
          // Если action_type переведен, но action не содержит перевода, обновляем
          const translatedAction = actionLabels[activity.action_type];
          if (!activity.action.includes(translatedAction)) {
            activity.action = translatedAction;
          }
        }
        return activity;
      }
      
      // Если action на английском, переводим
      if (activity.action && englishActionTranslations[activity.action]) {
        activity.action = englishActionTranslations[activity.action];
      } else if (activity.action_type && actionLabels[activity.action_type]) {
        activity.action = actionLabels[activity.action_type];
      } else if (!activity.action && activity.action_type) {
        activity.action = actionLabels[activity.action_type] || activity.action_type;
      } else if (activity.action) {
        // Пытаемся перевести по action_type если action не переведен
        if (activity.action_type && actionLabels[activity.action_type]) {
          activity.action = actionLabels[activity.action_type];
        }
      }
      
      return activity;
    });

    res.json({
      activities,
      total: total.count,
      page: Number(page),
      limit: Number(limit),
    });
  } catch (error: any) {
    console.error('Ошибка при получении активности:', error);
    res.status(500).json({ message: 'Ошибка сервера', error: error?.message });
  }
});

// Создать запись активности (для тестирования или интеграции)
router.post('/', authenticate, async (req: Request, res: Response) => {
  try {
    const { 
      user_id, action, action_type, entity_type, entity_id,
      details, metadata, ip_address, user_agent 
    } = req.body;

    const metadataStr = metadata ? (typeof metadata === 'object' ? JSON.stringify(metadata) : metadata) : null;

    const result = await run(
      `INSERT INTO user_activity (
        user_id, action, action_type, entity_type, entity_id,
        details, metadata, ip_address, user_agent
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        user_id || null, 
        action, 
        action_type || 'other',
        entity_type || null,
        entity_id || null,
        details || null, 
        metadataStr,
        ip_address || null,
        user_agent || null
      ]
    );

    const newActivity = await queryOne('SELECT * FROM user_activity WHERE id = ?', [result.lastID]);
    res.status(201).json(newActivity);
  } catch (error: any) {
    console.error('Ошибка при создании активности:', error);
    res.status(500).json({ message: 'Ошибка сервера', error: error?.message });
  }
});

export default router;

