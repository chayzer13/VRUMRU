import express, { Request, Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { requirePermission } from '../middleware/permissions';
import { query, queryOne, run } from '../database';
import { body, validationResult } from 'express-validator';
import path from 'path';
import fs from 'fs';

// Условный импорт multer
let avatarUpload: any;
try {
  const uploadModule = require('../middleware/upload');
  avatarUpload = uploadModule.avatarUpload;
} catch (error) {
  console.warn('⚠️ Multer не установлен. Функция загрузки аватарок будет недоступна.');
  avatarUpload = null;
}

const router = express.Router();

// Получить всех пользователей
router.get('/', authenticate, async (req, res) => {
  try {
    const { page = 1, limit = 20, search } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    let sql = 'SELECT * FROM users WHERE 1=1';
    const params: any[] = [];

    if (search) {
      sql += ' AND (name LIKE ? OR email LIKE ?)';
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm);
    }

    sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(Number(limit), offset);

    const users = await query(sql, params);
    const total = await queryOne('SELECT COUNT(*) as count FROM users');

    res.json({
      users,
      total: total.count,
      page: Number(page),
      limit: Number(limit),
    });
  } catch (error) {
    console.error('Ошибка при получении пользователей:', error);
    res.status(500).json({ message: 'Ошибка сервера' });
  }
});

// Получить одного пользователя
router.get('/:id', authenticate, async (req, res) => {
  try {
    const user = await queryOne('SELECT * FROM users WHERE id = ?', [req.params.id]);
    if (!user) {
      return res.status(404).json({ message: 'Пользователь не найден' });
    }

    // Получить активность пользователя
    const activity = await query(
      'SELECT * FROM user_activity WHERE user_id = ? ORDER BY created_at DESC LIMIT 50',
      [req.params.id]
    );

    res.json({ ...user, activity });
  } catch (error) {
    console.error('Ошибка при получении пользователя:', error);
    res.status(500).json({ message: 'Ошибка сервера' });
  }
});

// Создать пользователя
router.post(
  '/',
  authenticate,
  requirePermission('users.write'),
  [
    body('email').isEmail().withMessage('Некорректный email'),
    body('name').notEmpty().withMessage('Имя обязательно'),
  ],
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { email, name, phone, roles } = req.body;

      // Проверка на существующий email
      const existingUser = await queryOne('SELECT * FROM users WHERE email = ?', [email]);
      if (existingUser) {
        return res.status(400).json({ message: 'Пользователь с таким email уже существует' });
      }

      const rolesStr = Array.isArray(roles) ? JSON.stringify(roles) : (roles || '["buyer"]');

      const result = await run('INSERT INTO users (email, name, phone, roles) VALUES (?, ?, ?, ?)', [
        email,
        name,
        phone || null,
        rolesStr,
      ]);

      const newUser = await queryOne('SELECT * FROM users WHERE id = ?', [result.lastID]);
      res.status(201).json(newUser);
    } catch (error) {
      console.error('Ошибка при создании пользователя:', error);
      res.status(500).json({ message: 'Ошибка сервера' });
    }
  }
);

// Обновить пользователя
router.put('/:id', authenticate, requirePermission('users.write'), async (req: AuthRequest, res: Response) => {
    try {
      const { name, phone, roles, status } = req.body;

      const rolesStr = roles ? (Array.isArray(roles) ? JSON.stringify(roles) : roles) : undefined;

      if (rolesStr) {
        await run('UPDATE users SET name = ?, phone = ?, roles = ?, status = ? WHERE id = ?', [
          name,
          phone,
          rolesStr,
          status,
          req.params.id,
        ]);
      } else {
        await run('UPDATE users SET name = ?, phone = ?, status = ? WHERE id = ?', [
          name,
          phone,
          status,
          req.params.id,
        ]);
      }

    const updatedUser = await queryOne('SELECT * FROM users WHERE id = ?', [req.params.id]);
    res.json(updatedUser);
  } catch (error) {
    console.error('Ошибка при обновлении пользователя:', error);
    res.status(500).json({ message: 'Ошибка сервера' });
  }
});

// Загрузить аватар пользователя
router.post(
  '/:id/avatar',
  authenticate,
  requirePermission('users.write'),
  avatarUpload ? avatarUpload.single('avatar') : (req: Request, res: Response, next: any) => {
    res.status(503).json({ message: 'Функция загрузки аватарок недоступна. Установите multer: npm install multer @types/multer' });
  },
  async (req: Request, res: Response) => {
    try {
      const userId = req.params.id;
      const file = req.file as Express.Multer.File;
      
      if (!file) {
        return res.status(400).json({ message: 'Не выбран файл для загрузки' });
      }

      // Проверяем существование пользователя
      const user = await queryOne('SELECT id, avatar_url FROM users WHERE id = ?', [userId]);
      if (!user) {
        // Удаляем загруженный файл
        const filePath = path.join(__dirname, '../../uploads', file.filename);
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
        return res.status(404).json({ message: 'Пользователь не найден' });
      }

      // Удаляем старый аватар, если он есть
      if (user.avatar_url) {
        const oldFilePath = path.join(__dirname, '../../uploads', path.basename(user.avatar_url));
        if (fs.existsSync(oldFilePath)) {
          fs.unlinkSync(oldFilePath);
        }
      }

      // Обновляем avatar_url в БД
      const avatarUrl = `/uploads/${file.filename}`;
      await run('UPDATE users SET avatar_url = ? WHERE id = ?', [avatarUrl, userId]);

      const updatedUser = await queryOne('SELECT * FROM users WHERE id = ?', [userId]);
      res.json(updatedUser);
    } catch (error) {
      console.error('Ошибка при загрузке аватара:', error);
      res.status(500).json({ message: 'Ошибка сервера' });
    }
  }
);

// Удалить пользователя
router.delete('/:id', authenticate, requirePermission('users.delete'), async (req: AuthRequest, res: Response) => {
  try {
    // Удаляем аватар, если он есть
    const user = await queryOne('SELECT avatar_url FROM users WHERE id = ?', [req.params.id]);
    if (user && user.avatar_url) {
      const filePath = path.join(__dirname, '../../uploads', path.basename(user.avatar_url));
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }
    
    await run('DELETE FROM users WHERE id = ?', [req.params.id]);
    res.json({ message: 'Пользователь удален' });
  } catch (error) {
    console.error('Ошибка при удалении пользователя:', error);
    res.status(500).json({ message: 'Ошибка сервера' });
  }
});

export default router;

