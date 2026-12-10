# up09-database — Андруневич

REST API на Express + SQLite (better-sqlite3).

Предметная область: автомобили. Схема 1 (цепочка):

```
brands → cars → reviews
```

| Таблица | Поля |
|---|---|
| brands (марки) | id, title, created_at |
| cars (машины) | id, brand_id, title, in_stock (0/1 — в наличии), created_at |
| reviews (отзывы) | id, car_id, title, rating (1–5), created_at |

Внешние ключи объявлены с `ON DELETE CASCADE`: удаление марки удаляет её машины и отзывы на них, удаление машины — её отзывы.

## Запуск

```bash
npm install
rm -f database.db database.db-wal database.db-shm
npm run dev
```

## Эндпоинты

- `GET /api` — проверка сервиса
- `GET|POST /api/brands`, `GET|PATCH|DELETE /api/brands/:id`
- `GET|POST /api/cars`, `GET|PATCH|DELETE /api/cars/:id`
- `GET|POST /api/reviews`, `GET|PATCH|DELETE /api/reviews/:id`

Коллекция запросов — в папке `bruno-collection-andrinevich` (окружение `local`).

[SQLite](https://metanit.com/sql/sqlite/)
