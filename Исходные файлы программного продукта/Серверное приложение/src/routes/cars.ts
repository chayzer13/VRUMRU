import express, { Request, Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { requirePermission } from '../middleware/permissions';
import { query, queryOne, run } from '../database';
import { body, validationResult } from 'express-validator';
import path from 'path';
import fs from 'fs';

// Импорт multer middleware
import { upload } from '../middleware/upload';

const router = express.Router();

// Получить все автомобили
router.get('/', authenticate, async (req, res) => {
  try {
    const { page = 1, limit = 20, search, status, seller_id, brand, model, year_min, year_max, price_min, price_max } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    let sql = `
      SELECT 
        c.*,
        u.name as seller_name,
        u.email as seller_email,
        u.phone as seller_phone
      FROM cars c
      LEFT JOIN users u ON c.seller_id = u.id
      WHERE c.seller_id IS NOT NULL
    `;
    const params: any[] = [];

    if (search) {
      sql += ' AND (c.brand LIKE ? OR c.model LIKE ?)';
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm);
    }

    if (status) {
      sql += ' AND c.status = ?';
      params.push(status);
    }

    if (seller_id) {
      sql += ' AND c.seller_id = ?';
      params.push(seller_id);
    }

    if (brand) {
      sql += ' AND c.brand = ?';
      params.push(brand);
    }

    if (model) {
      sql += ' AND c.model LIKE ?';
      params.push(`%${model}%`);
    }

    if (year_min) {
      sql += ' AND c.year >= ?';
      params.push(Number(year_min));
    }

    if (year_max) {
      sql += ' AND c.year <= ?';
      params.push(Number(year_max));
    }

    if (price_min) {
      sql += ' AND c.price >= ?';
      params.push(Number(price_min));
    }

    if (price_max) {
      sql += ' AND c.price <= ?';
      params.push(Number(price_max));
    }

    sql += ' ORDER BY c.created_at DESC LIMIT ? OFFSET ?';
    params.push(Number(limit), offset);

    const cars = await query(sql, params);
    const total = await queryOne('SELECT COUNT(*) as count FROM cars');

    // Получаем изображения для каждого автомобиля
    let carsWithImages = cars || [];
    try {
      carsWithImages = await Promise.all(
        (cars || []).map(async (car: any) => {
          try {
            const images = await query(
              'SELECT * FROM car_images WHERE car_id = ? ORDER BY is_primary DESC, display_order ASC',
              [car.id]
            );
            return {
              ...car,
              images: images || [],
              primary_image: images?.find((img: any) => img.is_primary) || images?.[0] || null
            };
          } catch (imgError) {
            // Если таблица car_images не существует, возвращаем автомобиль без изображений
            console.warn(`Ошибка при получении изображений для автомобиля ${car.id}:`, imgError);
            return {
              ...car,
              images: [],
              primary_image: null
            };
          }
        })
      );
    } catch (error) {
      console.warn('Ошибка при получении изображений, возвращаем автомобили без изображений:', error);
      carsWithImages = cars || [];
    }

    res.json({
      cars: carsWithImages,
      total: total.count,
      page: Number(page),
      limit: Number(limit),
    });
  } catch (error) {
    console.error('Ошибка при получении автомобилей:', error);
    res.status(500).json({ message: 'Ошибка сервера' });
  }
});

// Получить один автомобиль
router.get('/:id', authenticate, async (req, res) => {
  try {
    const car = await queryOne(`
      SELECT 
        c.*,
        u.name as seller_name,
        u.email as seller_email,
        u.phone as seller_phone
      FROM cars c
      LEFT JOIN users u ON c.seller_id = u.id
      WHERE c.id = ?
    `, [req.params.id]);
    
    if (!car) {
      return res.status(404).json({ message: 'Автомобиль не найден' });
    }
    
    // Получаем изображения
    let images: any[] = [];
    try {
      images = await query(
        'SELECT * FROM car_images WHERE car_id = ? ORDER BY is_primary DESC, display_order ASC',
        [req.params.id]
      ) || [];
    } catch (imgError) {
      console.warn(`Ошибка при получении изображений для автомобиля ${req.params.id}:`, imgError);
    }
    
    res.json({
      ...car,
      images: images || [],
      primary_image: images?.find((img: any) => img.is_primary) || images?.[0] || null
    });
  } catch (error) {
    console.error('Ошибка при получении автомобиля:', error);
    res.status(500).json({ message: 'Ошибка сервера' });
  }
});

// Загрузить изображения для автомобиля
router.post(
  '/:id/images',
  authenticate,
  requirePermission('cars.write'),
  (req: Request, res: Response, next: any) => {
    if (!upload) {
      console.error('❌ Upload middleware не доступен');
      return res.status(503).json({ 
        message: 'Функция загрузки изображений недоступна. Установите multer: npm install multer @types/multer' 
      });
    }
    upload.array('images', 10)(req, res, next);
  },
  async (req: Request, res: Response) => {
    try {
      const carId = req.params.id;
      const files = (req as any).files as Express.Multer.File[];
      
      if (!files || files.length === 0) {
        return res.status(400).json({ message: 'Не выбраны файлы для загрузки' });
      }
      
      console.log(`📤 Загрузка ${files.length} изображений для автомобиля ${carId}`);

      // Проверяем существование автомобиля
      const car = await queryOne('SELECT id FROM cars WHERE id = ?', [carId]);
      if (!car) {
        // Удаляем загруженные файлы
        files.forEach(file => {
          const filePath = path.join(__dirname, '../../uploads', file.filename);
          if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
          }
        });
        return res.status(404).json({ message: 'Автомобиль не найден' });
      }

      // Получаем текущее количество изображений
      const existingImages = await query('SELECT COUNT(*) as count FROM car_images WHERE car_id = ?', [carId]);
      const currentCount = existingImages?.[0]?.count || 0;
      const isFirstImage = currentCount === 0;

      // Сохраняем информацию о файлах в БД
      const imageRecords = await Promise.all(
        files.map(async (file, index) => {
          const isPrimary = isFirstImage && index === 0 ? 1 : 0;
          const displayOrder = currentCount + index;
          
          const result = await run(
            `INSERT INTO car_images (car_id, image_path, image_name, is_primary, display_order)
             VALUES (?, ?, ?, ?, ?)`,
            [carId, `/uploads/${file.filename}`, file.originalname, isPrimary, displayOrder]
          );
          
          return {
            id: result.lastID,
            car_id: carId,
            image_path: `/uploads/${file.filename}`,
            image_name: file.originalname,
            is_primary: isPrimary,
            display_order: displayOrder
          };
        })
      );

      console.log(`✅ Успешно загружено ${imageRecords.length} изображений для автомобиля ${carId}`);
      res.status(201).json({ images: imageRecords });
    } catch (error: any) {
      console.error('❌ Ошибка при загрузке изображений:', error);
      console.error('Детали ошибки:', error?.message || error);
      res.status(500).json({ 
        message: 'Ошибка при загрузке изображений',
        error: process.env.NODE_ENV === 'development' ? error?.message : undefined
      });
    }
  }
);

// Удалить изображение
router.delete(
  '/:id/images/:imageId',
  authenticate,
  requirePermission('cars.write'),
  async (req: Request, res: Response) => {
    try {
      const { id: carId, imageId } = req.params;
      
      // Получаем информацию об изображении
      const image = await queryOne('SELECT * FROM car_images WHERE id = ? AND car_id = ?', [imageId, carId]);
      if (!image) {
        return res.status(404).json({ message: 'Изображение не найдено' });
      }

      // Удаляем файл
      const filePath = path.join(__dirname, '../../uploads', path.basename(image.image_path));
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }

      // Удаляем запись из БД
      await run('DELETE FROM car_images WHERE id = ?', [imageId]);

      // Если удалили основное изображение, делаем первое оставшееся основным
      if (image.is_primary) {
        const remainingImages = await query(
          'SELECT id FROM car_images WHERE car_id = ? ORDER BY display_order ASC LIMIT 1',
          [carId]
        );
        if (remainingImages && remainingImages.length > 0) {
          await run('UPDATE car_images SET is_primary = 1 WHERE id = ?', [remainingImages[0].id]);
        }
      }

      res.json({ message: 'Изображение удалено' });
    } catch (error) {
      console.error('Ошибка при удалении изображения:', error);
      res.status(500).json({ message: 'Ошибка сервера' });
    }
  }
);

// Установить основное изображение
router.put(
  '/:id/images/:imageId/primary',
  authenticate,
  requirePermission('cars.write'),
  async (req: Request, res: Response) => {
    try {
      const { id: carId, imageId } = req.params;
      
      // Сбрасываем все основные изображения
      await run('UPDATE car_images SET is_primary = 0 WHERE car_id = ?', [carId]);
      
      // Устанавливаем новое основное изображение
      await run('UPDATE car_images SET is_primary = 1 WHERE id = ? AND car_id = ?', [imageId, carId]);
      
      res.json({ message: 'Основное изображение обновлено' });
    } catch (error) {
      console.error('Ошибка при обновлении основного изображения:', error);
      res.status(500).json({ message: 'Ошибка сервера' });
    }
  }
);

// Создать автомобиль
router.post(
  '/',
  authenticate,
  requirePermission('cars.write'),
  [
    body('brand').notEmpty().withMessage('Марка обязательна'),
    body('model').notEmpty().withMessage('Модель обязательна'),
    body('year').isInt({ min: 1900, max: 2100 }).withMessage('Некорректный год'),
    body('price').isFloat({ min: 0 }).withMessage('Цена должна быть положительным числом'),
    body('seller_id').notEmpty().withMessage('Продавец обязателен'),
  ],
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { 
        brand, model, generation, year, price, mileage, 
        engine_volume, engine_power, fuel_type, transmission,
        drive_type, body_type, color, vin, status, description, seller_id, image_url
      } = req.body;

      if (!seller_id) {
        return res.status(400).json({ message: 'Продавец обязателен для создания объявления' });
      }

      const result = await run(
        `INSERT INTO cars (
          brand, model, generation, year, price, mileage,
          engine_volume, engine_power, fuel_type, transmission,
          drive_type, body_type, color, vin, status, description, seller_id, image_url
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          brand, model, generation || null, year, price, mileage || null,
          engine_volume || null, engine_power || null, fuel_type || null, transmission || null,
          drive_type || null, body_type || null, color || null, vin || null,
          status || 'На продаже', description || null, seller_id || null, image_url || null
        ]
      );

      const newCar = await queryOne(`
        SELECT 
          c.*,
          u.name as seller_name,
          u.email as seller_email,
          u.phone as seller_phone
        FROM cars c
        LEFT JOIN users u ON c.seller_id = u.id
        WHERE c.id = ?
      `, [result.lastID]);
      
      // Получаем изображения
      let images: any[] = [];
      try {
        images = await query('SELECT * FROM car_images WHERE car_id = ? ORDER BY is_primary DESC, display_order ASC', [result.lastID]) || [];
      } catch (imgError) {
        console.warn(`Ошибка при получении изображений для нового автомобиля:`, imgError);
      }
      
      res.status(201).json({
        ...newCar,
        images: images || [],
        primary_image: images?.find((img: any) => img.is_primary) || images?.[0] || null
      });
    } catch (error) {
      console.error('Ошибка при создании автомобиля:', error);
      res.status(500).json({ message: 'Ошибка сервера' });
    }
  }
);

// Обновить автомобиль
router.put('/:id', authenticate, requirePermission('cars.write'), async (req: AuthRequest, res: Response) => {
    try {
      // Сначала получаем текущие данные автомобиля
      const currentCar = await queryOne('SELECT * FROM cars WHERE id = ?', [req.params.id]);
      
      if (!currentCar) {
        return res.status(404).json({ message: 'Автомобиль не найден' });
      }

      const { 
        brand, model, generation, year, price, mileage,
        engine_volume, engine_power, fuel_type, transmission,
        drive_type, body_type, color, vin, status, description, seller_id, image_url
      } = req.body;

      // Используем переданные значения или оставляем существующие для обязательных полей
      const updateBrand = brand !== undefined && brand !== null ? brand : currentCar.brand;
      const updateModel = model !== undefined && model !== null ? model : currentCar.model;
      const updateYear = year !== undefined && year !== null ? year : currentCar.year;
      const updatePrice = price !== undefined && price !== null ? price : currentCar.price;

      // Проверяем обязательные поля
      if (!updateBrand || !updateModel) {
        return res.status(400).json({ message: 'Марка и модель обязательны для заполнения' });
      }

      await run(
        `UPDATE cars SET 
          brand = ?, model = ?, generation = ?, year = ?, price = ?, mileage = ?,
          engine_volume = ?, engine_power = ?, fuel_type = ?, transmission = ?,
          drive_type = ?, body_type = ?, color = ?, vin = ?,
          status = ?, description = ?, seller_id = ?, image_url = ?, updated_at = CURRENT_TIMESTAMP 
        WHERE id = ?`,
        [
          updateBrand, 
          updateModel, 
          generation !== undefined ? generation : currentCar.generation,
          updateYear,
          updatePrice,
          mileage !== undefined ? mileage : currentCar.mileage,
          engine_volume !== undefined ? engine_volume : currentCar.engine_volume,
          engine_power !== undefined ? engine_power : currentCar.engine_power,
          fuel_type !== undefined ? fuel_type : currentCar.fuel_type,
          transmission !== undefined ? transmission : currentCar.transmission,
          drive_type !== undefined ? drive_type : currentCar.drive_type,
          body_type !== undefined ? body_type : currentCar.body_type,
          color !== undefined ? color : currentCar.color,
          vin !== undefined ? vin : currentCar.vin,
          status !== undefined ? status : currentCar.status || 'На продаже',
          description !== undefined ? description : currentCar.description,
          seller_id !== undefined ? seller_id : currentCar.seller_id,
          image_url !== undefined ? image_url : currentCar.image_url,
          req.params.id
        ]
      );

    const updatedCar = await queryOne(`
      SELECT 
        c.*,
        u.name as seller_name,
        u.email as seller_email,
        u.phone as seller_phone
      FROM cars c
      LEFT JOIN users u ON c.seller_id = u.id
      WHERE c.id = ?
    `, [req.params.id]);
    
    // Получаем изображения
    let images: any[] = [];
    try {
      images = await query('SELECT * FROM car_images WHERE car_id = ? ORDER BY is_primary DESC, display_order ASC', [req.params.id]) || [];
    } catch (imgError) {
      console.warn(`Ошибка при получении изображений для обновленного автомобиля:`, imgError);
    }
    
    res.json({
      ...updatedCar,
      images: images || [],
      primary_image: images?.find((img: any) => img.is_primary) || images?.[0] || null
    });
  } catch (error) {
    console.error('Ошибка при обновлении автомобиля:', error);
    res.status(500).json({ message: 'Ошибка сервера' });
  }
});

// Удалить автомобиль
router.delete('/:id', authenticate, requirePermission('cars.delete'), async (req: AuthRequest, res: Response) => {
  try {
    // Получаем все изображения автомобиля
    const images = await query('SELECT * FROM car_images WHERE car_id = ?', [req.params.id]);
    
    // Удаляем файлы изображений
    if (images && images.length > 0) {
      images.forEach((image: any) => {
        const filePath = path.join(__dirname, '../../uploads', path.basename(image.image_path));
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      });
    }
    
    // Удаляем автомобиль (изображения удалятся каскадно из-за ON DELETE CASCADE)
    await run('DELETE FROM cars WHERE id = ?', [req.params.id]);
    res.json({ message: 'Автомобиль удален' });
  } catch (error) {
    console.error('Ошибка при удалении автомобиля:', error);
    res.status(500).json({ message: 'Ошибка сервера' });
  }
});

export default router;

