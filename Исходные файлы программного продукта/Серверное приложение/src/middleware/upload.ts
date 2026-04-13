import path from 'path';
import fs from 'fs';

let multer: any;
try {
  // Используем require для динамической загрузки
  multer = require('multer');
  if (multer && multer.default) {
    multer = multer.default;
  }
  console.log('✅ Multer успешно загружен');
} catch (error: any) {
  console.error('❌ Ошибка при загрузке multer:', error?.message || error);
  console.error('⚠️ Multer не установлен. Установите: npm install multer @types/multer');
  multer = null;
}

// Создаем директорию для загрузок, если её нет
const uploadsDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

let upload: any = null;
let avatarUpload: any = null;

if (multer) {
  const fileFilter = (req: any, file: Express.Multer.File, cb: any) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (extname && mimetype) {
      cb(null, true);
    } else {
      cb(new Error('Разрешены только изображения (jpeg, jpg, png, gif, webp)'));
    }
  };

  try {
    // Storage для автомобилей
    const storage = multer.diskStorage({
      destination: (req: any, file: any, cb: any) => {
        cb(null, uploadsDir);
      },
      filename: (req: any, file: any, cb: any) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = path.extname(file.originalname);
        cb(null, `car-${uniqueSuffix}${ext}`);
      }
    });

    upload = multer({
      storage,
      fileFilter,
      limits: {
        fileSize: 10 * 1024 * 1024 // 10MB
      }
    });
    
    console.log('✅ Upload middleware успешно инициализирован');
  } catch (error: any) {
    console.error('❌ Ошибка при инициализации upload middleware:', error?.message || error);
    upload = null;
  }

  // Создаем отдельный storage для аватарок
  try {
    const avatarStorage = multer.diskStorage({
      destination: (req: any, file: any, cb: any) => {
        cb(null, uploadsDir);
      },
      filename: (req: any, file: any, cb: any) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = path.extname(file.originalname);
        cb(null, `avatar-${uniqueSuffix}${ext}`);
      }
    });

    avatarUpload = multer({
      storage: avatarStorage,
      fileFilter,
      limits: {
        fileSize: 5 * 1024 * 1024 // 5MB для аватарок
      }
    });
    console.log('✅ Avatar upload middleware успешно инициализирован');
  } catch (error: any) {
    console.error('❌ Ошибка при инициализации avatar upload middleware:', error?.message || error);
    avatarUpload = null;
  }
} else {
  console.warn('⚠️ Multer не доступен, upload middleware не инициализирован');
}

export { upload, avatarUpload };

