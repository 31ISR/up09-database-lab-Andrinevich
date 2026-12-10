# up09-database — Андриневич

REST API на Express + SQLite (better-sqlite3).

Предметная область: онлайн-курсы. Схема 1 (цепочка):

```
courses → lessons → reviews
```

| Таблица | Поля |
|---|---|
| courses | id, title, created_at |
| lessons | id, course_id, title, done (0/1), created_at |
| reviews | id, lesson_id, title, rating (1–5), created_at |

Внешние ключи объявлены с `ON DELETE CASCADE`: удаление курса удаляет его уроки и отзывы, удаление урока — его отзывы.

## Запуск

```bash
npm install
rm -f database.db database.db-wal database.db-shm
npm run dev
```

## Эндпоинты

- `GET /api` — проверка сервиса
- `GET|POST /api/courses`, `GET|PATCH|DELETE /api/courses/:id`
- `GET|POST /api/lessons`, `GET|PATCH|DELETE /api/lessons/:id`
- `GET|POST /api/reviews`, `GET|PATCH|DELETE /api/reviews/:id`

Коллекция запросов — в папке `bruno-collection-andrinevich` (окружение `local`).

[SQLite](https://metanit.com/sql/sqlite/)
