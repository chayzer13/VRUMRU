import express, { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { queryOne } from '../database';
import { body, validationResult } from 'express-validator';

const router = express.Router();

router.post(
  '/login',
  [
    body('email').isEmail().withMessage('Некорректный email'),
    body('password').notEmpty().withMessage('Пароль обязателен'),
  ],
  async (req: Request, res: Response) => {
    try {
      console.log('Запрос на авторизацию:', req.body.email);
      
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        console.log('Ошибки валидации:', errors.array());
        return res.status(400).json({ errors: errors.array() });
      }

      const { email, password } = req.body;
      console.log('Поиск администратора с email:', email);

      let admin;
      try {
        admin = await queryOne('SELECT * FROM admins WHERE email = ?', [email]);
        console.log('Результат поиска администратора:', admin ? 'найден' : 'не найден');
      } catch (dbError: any) {
        console.error('Ошибка при запросе к базе данных:', dbError);
        console.error('SQL ошибка:', dbError.message);
        return res.status(500).json({ 
          message: 'Ошибка базы данных', 
          error: dbError.message 
        });
      }

      if (!admin) {
        console.log('Администратор не найден');
        return res.status(401).json({ message: 'Неверный email или пароль' });
      }

      console.log('Проверка пароля...');
      let isPasswordValid;
      try {
        isPasswordValid = await bcrypt.compare(password, admin.password);
      } catch (bcryptError: any) {
        console.error('Ошибка при проверке пароля:', bcryptError);
        return res.status(500).json({ 
          message: 'Ошибка при проверке пароля', 
          error: bcryptError.message 
        });
      }

      if (!isPasswordValid) {
        console.log('Неверный пароль');
        return res.status(401).json({ message: 'Неверный email или пароль' });
      }

      console.log('Пароль верный, создание токена...');
      const jwtSecret = process.env.JWT_SECRET || 'secret';
      const expiresIn = process.env.JWT_EXPIRES_IN || '7d';
      
      let token;
      try {
        // @ts-ignore - jsonwebtoken types issue
        token = jwt.sign(
          { adminId: admin.id, email: admin.email, role: admin.role },
          jwtSecret,
          { expiresIn }
        );
        console.log('Токен создан успешно');
      } catch (jwtError: any) {
        console.error('Ошибка при создании токена:', jwtError);
        return res.status(500).json({ 
          message: 'Ошибка при создании токена', 
          error: jwtError.message 
        });
      }

      const response = {
        token,
        admin: {
          id: admin.id,
          email: admin.email,
          name: admin.name,
          role: admin.role,
        },
      };
      
      console.log('Авторизация успешна для:', admin.email);
      res.json(response);
    } catch (error: any) {
      console.error('Критическая ошибка при входе:', error);
      console.error('Stack trace:', error.stack);
      res.status(500).json({ 
        message: 'Ошибка сервера',
        error: error?.message || 'Неизвестная ошибка',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  }
);

export default router;

