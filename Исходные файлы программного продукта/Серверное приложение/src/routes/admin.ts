import express, { Response } from 'express';
import bcrypt from 'bcryptjs';
import { authenticate, requireSuperAdmin, AuthRequest } from '../middleware/auth';
import { query, queryOne, run } from '../database';
import { body, validationResult } from 'express-validator';

const router = express.Router();

// Получить всех администраторов
router.get('/admins', authenticate, requireSuperAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const admins = await query('SELECT id, email, name, role, created_at FROM admins ORDER BY created_at DESC');
    res.json(admins);
  } catch (error) {
    console.error('Ошибка при получении администраторов:', error);
    res.status(500).json({ message: 'Ошибка сервера' });
  }
});

// Создать нового администратора
router.post(
  '/admins',
  authenticate,
  requireSuperAdmin,
  [
    body('email').isEmail().withMessage('Некорректный email'),
    body('password').isLength({ min: 6 }).withMessage('Пароль должен быть минимум 6 символов'),
    body('name').notEmpty().withMessage('Имя обязательно'),
  ],
  async (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { email, password, name, role = 'analyst' } = req.body;

      // Проверка на существующий email
      const existingAdmin = await queryOne('SELECT * FROM admins WHERE email = ?', [email]);
      if (existingAdmin) {
        return res.status(400).json({ message: 'Администратор с таким email уже существует' });
      }

      // Валидация роли
      const validRoles = ['super_admin', 'marketer', 'analyst', 'technician'];
      if (!validRoles.includes(role)) {
        return res.status(400).json({ message: 'Некорректная роль' });
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      const result = await run(
        'INSERT INTO admins (email, password, name, role) VALUES (?, ?, ?, ?)',
        [email, hashedPassword, name, role]
      );

      const newAdmin = await queryOne('SELECT id, email, name, role, created_at FROM admins WHERE id = ?', [
        result.lastID,
      ]);

      res.status(201).json(newAdmin);
    } catch (error) {
      console.error('Ошибка при создании администратора:', error);
      res.status(500).json({ message: 'Ошибка сервера' });
    }
  }
);

// Удалить администратора
router.delete('/admins/:id', authenticate, requireSuperAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    if (parseInt(id) === (req as AuthRequest).adminId) {
      return res.status(400).json({ message: 'Нельзя удалить самого себя' });
    }

    await run('DELETE FROM admins WHERE id = ?', [id]);
    res.json({ message: 'Администратор удален' });
  } catch (error) {
    console.error('Ошибка при удалении администратора:', error);
    res.status(500).json({ message: 'Ошибка сервера' });
  }
});

export default router;

