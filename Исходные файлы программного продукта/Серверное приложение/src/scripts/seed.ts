import { initDatabase } from '../database';
import { seedDatabase } from '../utils/seedData';

async function main() {
  try {
    console.log('🚀 Инициализация базы данных...');
    await initDatabase();
    
    console.log('🌱 Заполнение базы данных тестовыми данными...');
    await seedDatabase(true); // force = true для принудительного заполнения
    
    console.log('✅ Готово! Данные успешно сгенерированы.');
    process.exit(0);
  } catch (error: any) {
    console.error('❌ Ошибка при генерации данных:', error);
    process.exit(1);
  }
}

main();

