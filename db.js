const path = require('path')
const Database = require('better-sqlite3')

const dbPath = process.env.DB_PATH || path.join(__dirname, 'database.db')
const db = new Database(dbPath)

db.pragma('foreign_keys = ON')
db.pragma('journal_mode = WAL')

db.exec(`
    CREATE TABLE IF NOT EXISTS brands (
        id         INTEGER PRIMARY KEY AUTOINCREMENT,
        title      TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS cars (
        id         INTEGER PRIMARY KEY AUTOINCREMENT,
        brand_id   INTEGER NOT NULL,
        title      TEXT NOT NULL,
        in_stock   INTEGER NOT NULL DEFAULT 0 CHECK (in_stock IN (0, 1)),
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (brand_id) REFERENCES brands(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS reviews (
        id         INTEGER PRIMARY KEY AUTOINCREMENT,
        car_id     INTEGER NOT NULL,
        title      TEXT NOT NULL,
        rating     INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (car_id) REFERENCES cars(id) ON DELETE CASCADE
    );
`)

db.pragma('user_version = 1')

module.exports = db
