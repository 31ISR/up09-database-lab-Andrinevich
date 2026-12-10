const express = require('express')
const db = require('../db')

const router = express.Router()

const selectAll = db.prepare(
    'SELECT id, title, created_at FROM courses ORDER BY id',
)
const selectById = db.prepare(
    'SELECT id, title, created_at FROM courses WHERE id = ?',
)
const insertCourse = db.prepare('INSERT INTO courses (title) VALUES (?)')
const updateCourse = db.prepare('UPDATE courses SET title = ? WHERE id = ?')
const deleteCourse = db.prepare('DELETE FROM courses WHERE id = ?')

// Возвращает число или null, если id невалиден
function parseId(value) {
    const id = Number(value)
    return Number.isInteger(id) && id > 0 ? id : null
}

// Возвращает { title } или { error }
function validateTitle(rawTitle) {
    if (typeof rawTitle !== 'string') {
        return { error: 'Поле title обязательно и должно быть строкой' }
    }
    const title = rawTitle.trim()
    if (title.length === 0) {
        return { error: 'Поле title не может быть пустым' }
    }
    if (title.length > 200) {
        return { error: 'Поле title не должно быть длиннее 200 символов' }
    }
    return { title }
}

router.get('/', (req, res) => {
    res.json(selectAll.all())
})

router.post('/', (req, res) => {
    const { title, error } = validateTitle(req.body?.title)
    if (error) {
        return res.status(400).json({ error })
    }

    const { lastInsertRowid } = insertCourse.run(title)

    res.status(201).json(selectById.get(lastInsertRowid))
})

router.get('/:id', (req, res) => {
    const id = parseId(req.params.id)
    if (id === null) {
        return res.status(400).json({
            error: 'Параметр id должен быть положительным целым числом',
        })
    }

    const row = selectById.get(id)
    if (!row) {
        return res.status(404).json({ error: `Курс с id=${id} не найден` })
    }

    res.json(row)
})

router.patch('/:id', (req, res) => {
    const id = parseId(req.params.id)
    if (id === null) {
        return res.status(400).json({
            error: 'Параметр id должен быть положительным целым числом',
        })
    }

    if (!selectById.get(id)) {
        return res.status(404).json({ error: `Курс с id=${id} не найден` })
    }

    const { title, error } = validateTitle(req.body?.title)
    if (error) {
        return res.status(400).json({ error })
    }

    updateCourse.run(title, id)

    res.json(selectById.get(id))
})

router.delete('/:id', (req, res) => {
    const id = parseId(req.params.id)
    if (id === null) {
        return res.status(400).json({
            error: 'Параметр id должен быть положительным целым числом',
        })
    }

    const { changes } = deleteCourse.run(id)
    if (changes === 0) {
        return res.status(404).json({ error: `Курс с id=${id} не найден` })
    }

    res.status(204).end()
})

module.exports = router
