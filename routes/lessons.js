const express = require('express')
const db = require('../db')

const router = express.Router()

const selectAll = db.prepare(
    'SELECT id, course_id, title, done, created_at FROM lessons ORDER BY id',
)
const selectById = db.prepare(
    'SELECT id, course_id, title, done, created_at FROM lessons WHERE id = ?',
)
const insertLesson = db.prepare(
    'INSERT INTO lessons (course_id, title) VALUES (?, ?)',
)
const updateLesson = db.prepare(
    'UPDATE lessons SET title = ?, done = ? WHERE id = ?',
)
const deleteLesson = db.prepare('DELETE FROM lessons WHERE id = ?')
const selectParent = db.prepare('SELECT id FROM courses WHERE id = ?')

function parseId(value) {
    const id = Number(value)
    return Number.isInteger(id) && id > 0 ? id : null
}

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

const serialize = (row) => ({ ...row, done: Boolean(row.done) })

router.get('/', (req, res) => {
    res.json(selectAll.all().map(serialize))
})

router.post('/', (req, res) => {
    const courseId = req.body?.course_id
    if (!Number.isInteger(courseId) || courseId <= 0) {
        return res.status(400).json({
            error: 'Поле course_id должно быть положительным целым числом',
        })
    }

    const { title, error } = validateTitle(req.body?.title)
    if (error) {
        return res.status(400).json({ error })
    }

    if (!selectParent.get(courseId)) {
        return res
            .status(404)
            .json({ error: `Курс с id=${courseId} не найден` })
    }

    const { lastInsertRowid } = insertLesson.run(courseId, title)

    res.status(201).json(serialize(selectById.get(lastInsertRowid)))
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
        return res.status(404).json({ error: `Урок с id=${id} не найден` })
    }

    res.json(serialize(row))
})

router.patch('/:id', (req, res) => {
    const id = parseId(req.params.id)
    if (id === null) {
        return res.status(400).json({
            error: 'Параметр id должен быть положительным целым числом',
        })
    }

    const row = selectById.get(id)
    if (!row) {
        return res.status(404).json({ error: `Урок с id=${id} не найден` })
    }

    const body = req.body ?? {}
    const hasTitle = Object.prototype.hasOwnProperty.call(body, 'title')
    const hasDone = Object.prototype.hasOwnProperty.call(body, 'done')

    if (!hasTitle && !hasDone) {
        return res
            .status(400)
            .json({ error: 'Передайте хотя бы одно поле: title или done' })
    }

    if (hasDone && typeof body.done !== 'boolean') {
        return res
            .status(400)
            .json({ error: 'Поле done должно быть boolean (true или false)' })
    }

    let title = row.title
    if (hasTitle) {
        const result = validateTitle(body.title)
        if (result.error) {
            return res.status(400).json({ error: result.error })
        }
        title = result.title
    }

    const done = hasDone ? (body.done ? 1 : 0) : row.done

    updateLesson.run(title, done, id)

    res.json(serialize(selectById.get(id)))
})

router.delete('/:id', (req, res) => {
    const id = parseId(req.params.id)
    if (id === null) {
        return res.status(400).json({
            error: 'Параметр id должен быть положительным целым числом',
        })
    }

    const { changes } = deleteLesson.run(id)
    if (changes === 0) {
        return res.status(404).json({ error: `Урок с id=${id} не найден` })
    }

    res.status(204).end()
})

module.exports = router
