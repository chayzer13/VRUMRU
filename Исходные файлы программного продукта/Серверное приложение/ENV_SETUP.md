# Настройка .env файла

Создайте файл `.env` в папке `backend` со следующим содержимым:

```
PORT=5000
JWT_SECRET=your-secret-key-change-in-production
JWT_EXPIRES_IN=7d
DB_PATH=./database.sqlite
```

**Важно:** Измените `JWT_SECRET` на случайную строку для продакшена!






