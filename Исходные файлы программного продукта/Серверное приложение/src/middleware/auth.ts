import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

export interface AuthRequest extends Request {
  adminId?: number;
  adminRole?: string;
}

export const authenticate = (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    console.log('Auth header:', authHeader ? 'present' : 'missing');
    
    const token = authHeader?.split(' ')[1];

    if (!token) {
      console.log('Токен не предоставлен');
      return res.status(401).json({ message: 'Токен не предоставлен' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret') as any;
    console.log('Токен расшифрован:', { adminId: decoded.adminId, role: decoded.role });
    req.adminId = decoded.adminId;
    req.adminRole = decoded.role;
    next();
  } catch (error: any) {
    console.error('Ошибка аутентификации:', error.message);
    return res.status(401).json({ message: 'Недействительный токен', error: error.message });
  }
};

export const requireSuperAdmin = (req: AuthRequest, res: Response, next: NextFunction) => {
  if (req.adminRole !== 'super_admin') {
    return res.status(403).json({ message: 'Требуются права супер-администратора' });
  }
  next();
};

