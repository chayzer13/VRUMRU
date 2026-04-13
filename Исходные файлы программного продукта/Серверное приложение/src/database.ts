import sqlite3 from 'sqlite3';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();

// Путь к базе данных относительно текущей директории (backend/)
const dbPath = process.env.DB_PATH || './database.sqlite';
console.log('Подключение к базе данных:', dbPath);
console.log('Рабочая директория:', process.cwd());

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('❌ Ошибка подключения к базе данных:', err.message);
    console.error('Путь к БД:', dbPath);
  } else {
    console.log('✅ Подключение к базе данных установлено');
  }
});

export const initDatabase = () => {
  return new Promise<void>((resolve, reject) => {
    console.log('Инициализация базы данных...');
    db.serialize(() => {
      // Таблица администраторов
      db.run(`
        CREATE TABLE IF NOT EXISTS admins (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          email TEXT UNIQUE NOT NULL,
          password TEXT NOT NULL,
          name TEXT NOT NULL,
          role TEXT DEFAULT 'admin',
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `, (err) => {
        if (err) {
          console.error('Ошибка при создании таблицы admins:', err);
          reject(err);
          return;
        }
        console.log('✅ Таблица admins создана/проверена');
      });

      // Таблица пользователей (клиенты площадки)
      db.run(`
        CREATE TABLE IF NOT EXISTS users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          email TEXT UNIQUE NOT NULL,
          name TEXT NOT NULL,
          phone TEXT,
          roles TEXT DEFAULT '["buyer"]',
          avatar_url TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          last_activity DATETIME,
          status TEXT DEFAULT 'Активен'
        )
      `);
      
      // Добавляем поля если их нет (для существующих БД)
      db.all("PRAGMA table_info(users)", (err, rows: any) => {
        if (!err && rows) {
          const columns = Array.isArray(rows) ? rows.map((r: any) => r.name) : [];
          
          if (!columns.includes('roles')) {
            db.run(`ALTER TABLE users ADD COLUMN roles TEXT DEFAULT '["buyer"]'`, (err) => {
              if (err && !err.message.includes('duplicate column')) {
                console.error('Ошибка при добавлении поля roles:', err);
              }
            });
          }
          
          if (!columns.includes('avatar_url')) {
            db.run(`ALTER TABLE users ADD COLUMN avatar_url TEXT`, (err) => {
              if (err && !err.message.includes('duplicate column')) {
                console.error('Ошибка при добавлении поля avatar_url:', err);
              } else {
                console.log('✅ Поле avatar_url добавлено в таблицу users');
              }
            });
          }
        }
      });

      // Таблица автомобилей
      db.run(`
        CREATE TABLE IF NOT EXISTS cars (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          brand TEXT NOT NULL,
          model TEXT NOT NULL,
          generation TEXT,
          year INTEGER NOT NULL,
          price REAL NOT NULL,
          mileage INTEGER,
          engine_volume REAL,
          engine_power INTEGER,
          fuel_type TEXT,
          transmission TEXT,
          drive_type TEXT,
          body_type TEXT,
          color TEXT,
          vin TEXT,
          status TEXT DEFAULT 'На продаже',
          description TEXT,
          seller_id INTEGER,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (seller_id) REFERENCES users(id)
        )
      `);
      
      // Добавляем новые поля для автомобилей если их нет
      db.all("PRAGMA table_info(cars)", (err, rows: any) => {
        if (!err && rows) {
          const fields = Array.isArray(rows) ? rows.map((r: any) => r.name) : [];
          const newFields = ['generation', 'engine_volume', 'engine_power', 'fuel_type', 'transmission', 'drive_type', 'body_type', 'color', 'vin', 'seller_id', 'image_url'];
          
          newFields.forEach(field => {
            if (!fields.includes(field)) {
              if (field === 'seller_id') {
                db.run(`ALTER TABLE cars ADD COLUMN ${field} INTEGER`, (err) => {
                  if (err && !err.message.includes('duplicate column')) {
                    console.error(`Ошибка при добавлении поля ${field}:`, err);
                  }
                });
              } else {
                db.run(`ALTER TABLE cars ADD COLUMN ${field} TEXT`, (err) => {
                  if (err && !err.message.includes('duplicate column')) {
                    console.error(`Ошибка при добавлении поля ${field}:`, err);
                  }
                });
              }
            }
          });
        }
      });

      // Таблица активности пользователей
      db.run(`
        CREATE TABLE IF NOT EXISTS user_activity (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER,
          action TEXT NOT NULL,
          action_type TEXT NOT NULL DEFAULT 'other',
          entity_type TEXT,
          entity_id INTEGER,
          details TEXT,
          metadata TEXT,
          ip_address TEXT,
          user_agent TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users(id)
        )
      `);
      
      // Добавляем новые поля для активности если их нет
      db.all("PRAGMA table_info(user_activity)", (err, rows: any) => {
        if (!err && rows) {
          const fields = Array.isArray(rows) ? rows.map((r: any) => r.name) : [];
          const newFields = [
            { name: 'action_type', default: "'other'" },
            { name: 'entity_type', default: 'NULL' },
            { name: 'entity_id', default: 'NULL' },
            { name: 'metadata', default: 'NULL' },
            { name: 'user_agent', default: 'NULL' }
          ];
          
          newFields.forEach(field => {
            if (!fields.includes(field.name)) {
              db.run(`ALTER TABLE user_activity ADD COLUMN ${field.name} TEXT`, (err) => {
                if (err && !err.message.includes('duplicate column')) {
                  console.error(`Ошибка при добавлении поля ${field.name}:`, err);
                }
              });
            }
          });
        }
      });
      
      // Таблица изображений автомобилей
      db.run(`
        CREATE TABLE IF NOT EXISTS car_images (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          car_id INTEGER NOT NULL,
          image_path TEXT NOT NULL,
          image_name TEXT,
          is_primary INTEGER DEFAULT 0,
          display_order INTEGER DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (car_id) REFERENCES cars(id) ON DELETE CASCADE
        )
      `);
      
      // Индексы для быстрого поиска
      db.run(`CREATE INDEX IF NOT EXISTS idx_user_activity_user_id ON user_activity(user_id)`);
      db.run(`CREATE INDEX IF NOT EXISTS idx_car_images_car_id ON car_images(car_id)`);
      db.run(`CREATE INDEX IF NOT EXISTS idx_user_activity_action_type ON user_activity(action_type)`);
      db.run(`CREATE INDEX IF NOT EXISTS idx_user_activity_created_at ON user_activity(created_at)`);

      // Таблица аналитики
      db.run(`
        CREATE TABLE IF NOT EXISTS analytics (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          metric_name TEXT NOT NULL,
          metric_value REAL NOT NULL,
          date DATE NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Создание начального админ аккаунта
      const defaultAdminEmail = 'admin@vrum.ru';
      const defaultAdminPassword = 'admin123'; // В продакшене должен быть изменен
      const hashedPassword = bcrypt.hashSync(defaultAdminPassword, 10);

      // Небольшая задержка для завершения всех ALTER TABLE
      setTimeout(() => {
        db.get('SELECT * FROM admins WHERE email = ?', [defaultAdminEmail], (err, row) => {
          if (err) {
            console.error('Ошибка при проверке админа:', err);
            console.error('SQLite ошибка:', err.message);
            reject(err);
            return;
          }

          if (!row) {
            console.log('Создание начального админ аккаунта...');
            db.run(
              'INSERT INTO admins (email, password, name, role) VALUES (?, ?, ?, ?)',
              [defaultAdminEmail, hashedPassword, 'Главный администратор', 'super_admin'],
              (err) => {
                if (err) {
                  console.error('Ошибка при создании админа:', err);
                  console.error('SQLite ошибка:', err.message);
                  reject(err);
                } else {
                  console.log('✅ Начальный админ аккаунт создан:');
                  console.log(`   Email: ${defaultAdminEmail}`);
                  console.log(`   Password: ${defaultAdminPassword}`);
                  resolve();
                }
              }
            );
          } else {
            console.log('✅ База данных инициализирована');
            console.log('   Админ аккаунт уже существует');
            
            // Проверяем, нужно ли заполнить тестовыми данными
            db.get('SELECT COUNT(*) as count FROM users', [], (err, row: any) => {
              if (!err && row && row.count === 0) {
                console.log('📦 Заполнение базы данных тестовыми данными...');
                // Запускаем заполнение асинхронно, не блокируя resolve
                import('./utils/seedData').then(({ seedDatabase }) => {
                  seedDatabase().catch((seedError: any) => {
                    console.error('⚠️ Ошибка при заполнении тестовыми данными:', seedError?.message);
                  });
                }).catch((importError: any) => {
                  console.error('⚠️ Ошибка при импорте seedData:', importError?.message);
                });
              }
              
              // Миграция: привязываем объявления без пользователей к первому доступному продавцу
              db.get('SELECT COUNT(*) as count FROM cars WHERE seller_id IS NULL', [], (err, row: any) => {
                if (!err && row && row.count > 0) {
                  console.log(`🔧 Найдено ${row.count} объявлений без пользователей. Привязка к продавцам...`);
                  // Находим первого пользователя-продавца
                  db.get(`
                    SELECT id FROM users 
                    WHERE (roles LIKE '%private_seller%' OR roles LIKE '%car_dealership%' OR roles LIKE '%dealership%')
                    LIMIT 1
                  `, [], (err, seller: any) => {
                    if (!err && seller) {
                      db.run('UPDATE cars SET seller_id = ? WHERE seller_id IS NULL', [seller.id], (err) => {
                        if (err) {
                          console.error('⚠️ Ошибка при привязке объявлений:', err);
                        } else {
                          console.log(`✅ Объявления привязаны к пользователю ID: ${seller.id}`);
                        }
                      });
                    } else {
                      console.log('⚠️ Не найдено пользователей-продавцов для привязки объявлений');
                    }
                  });
                }
              });
              
              resolve();
            });
          }
        });
      }, 500); // Увеличена задержка до 500мс
    });
  });
};

export const getDb = () => db;

export const query = (sql: string, params: any[] = []): Promise<any> => {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) {
        console.error('Ошибка query:', err);
        console.error('SQL:', sql);
        console.error('Params:', params);
        reject(err);
      } else {
        resolve(rows || []);
      }
    });
  });
};

export const queryOne = (sql: string, params: any[] = []): Promise<any> => {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) {
        console.error('Ошибка queryOne:', err);
        console.error('SQL:', sql);
        console.error('Params:', params);
        reject(err);
      } else {
        resolve(row || null);
      }
    });
  });
};

export const run = (sql: string, params: any[] = []): Promise<{ lastID: number; changes: number }> => {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve({ lastID: this.lastID, changes: this.changes });
    });
  });
};

