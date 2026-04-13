import { Response, NextFunction } from 'express';
import { AuthRequest } from './auth';

export type AdminRole = 'super_admin' | 'marketer' | 'analyst' | 'technician';

// Определение прав доступа для каждой роли
const permissions: Record<AdminRole, string[]> = {
  super_admin: [
    'users.read', 'users.write', 'users.delete',
    'cars.read', 'cars.write', 'cars.delete',
    'activity.read', 'activity.write',
    'analytics.read', 'analytics.write',
    'admin.read', 'admin.write', 'admin.delete',
    'dashboard.read',
  ],
  marketer: [
    'users.read',
    'cars.read', 'cars.write',
    'activity.read',
    'analytics.read',
    'dashboard.read',
    'personalization.read', 'personalization.write',
  ],
  analyst: [
    'users.read',
    'cars.read',
    'activity.read',
    'analytics.read',
    'dashboard.read',
    'advanced-analytics.read',
  ],
  technician: [
    'users.read', 'users.write',
    'cars.read', 'cars.write',
    'activity.read', 'activity.write',
    'dashboard.read',
  ],
};

export const hasPermission = (role: AdminRole | undefined, permission: string): boolean => {
  if (!role) return false;
  if (role === 'super_admin') return true; // Супер-админ имеет все права
  return permissions[role]?.includes(permission) || false;
};

export const requirePermission = (permission: string) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    const role = req.adminRole as AdminRole;
    if (!hasPermission(role, permission)) {
      return res.status(403).json({ 
        message: 'Недостаточно прав доступа',
        required: permission,
        role: role
      });
    }
    next();
  };
};

// Middleware для проверки нескольких прав (OR логика)
export const requireAnyPermission = (...permissions: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    const role = req.adminRole as AdminRole;
    const hasAny = permissions.some(perm => hasPermission(role, perm));
    if (!hasAny) {
      return res.status(403).json({ 
        message: 'Недостаточно прав доступа',
        required: permissions,
        role: role
      });
    }
    next();
  };
};



