import express, { Response } from 'express';
import bcrypt from 'bcryptjs';
import { authenticate, AuthRequest } from '../middleware/auth';
import { queryOne, run } from '../database';
import { body, validationResult } from 'express-validator';

const router = express.Router();

// Получить профиль текущего администратора
router.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const admin = await queryOne('SELECT id, email, name, role, created_at FROM admins WHERE id = ?', [
      req.adminId,
    ]);

    if (!admin) {
      return res.status(404).json({ message: 'Администратор не найден' });
    }

    res.json(admin);
  } catch (error) {
    console.error('Ошибка при получении профиля:', error);
    res.status(500).json({ message: 'Ошибка сервера' });
  }
});

// Обновить профиль
router.put(
  '/',
  authenticate,
  [body('name').notEmpty().withMessage('Имя обязательно')],
  async (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { name } = req.body;

      await run('UPDATE admins SET name = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [
        name,
        req.adminId,
      ]);

      const updatedAdmin = await queryOne('SELECT id, email, name, role, created_at FROM admins WHERE id = ?', [
        req.adminId,
      ]);

      res.json(updatedAdmin);
    } catch (error) {
      console.error('Ошибка при обновлении профиля:', error);
      res.status(500).json({ message: 'Ошибка сервера' });
    }
  }
);

// Изменить пароль
router.put(
  '/password',
  authenticate,
  [
    body('currentPassword').notEmpty().withMessage('Текущий пароль обязателен'),
    body('newPassword').isLength({ min: 6 }).withMessage('Новый пароль должен быть минимум 6 символов'),
  ],
  async (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { currentPassword, newPassword } = req.body;

      const admin = await queryOne('SELECT * FROM admins WHERE id = ?', [req.adminId]);

      if (!admin) {
        return res.status(404).json({ message: 'Администратор не найден' });
      }

      const isPasswordValid = await bcrypt.compare(currentPassword, admin.password);

      if (!isPasswordValid) {
        return res.status(401).json({ message: 'Неверный текущий пароль' });
      }

      const hashedPassword = await bcrypt.hash(newPassword, 10);
      await run('UPDATE admins SET password = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [
        hashedPassword,
        req.adminId,
      ]);

      res.json({ message: 'Пароль успешно изменен' });
    } catch (error) {
      console.error('Ошибка при изменении пароля:', error);
      res.status(500).json({ message: 'Ошибка сервера' });
    }
  }
);

export default router;

