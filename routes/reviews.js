const express = require('express')
const db = require('../db')

const router = express.Router()

const selectAll = db.prepare(
    'SELECT id, lesson_id, title, rating, created_at FROM reviews ORDER BY id',
)
const selectById = db.prepare(
    'SELECT id, lesson_id, title, rating, created_at FROM reviews WHERE id = ?',
)
const insertReview = db.prepare(
    'INSERT INTO reviews (lesson_id, title, rating) VALUES (?, ?, ?)',
)
const updateReview = db.prepare(
    'UPDATE reviews SET title = ?, rating = ? WHERE id = ?',
)
const deleteReview = db.prepare('DELETE FROM reviews WHERE id = ?')
const selectParent = db.prepare('SELECT id FROM lessons WHERE id = ?')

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

function isValidRating(rating) {
    return (
        typeof rating === 'number' &&
        Number.isInteger(rating) &&
        rating >= 1 &&
        rating <= 5
    )
}

const RATING_ERROR = 'Поле rating должно быть целым числом от 1 до 5'

router.get('/', (req, res) => {
    res.json(selectAll.all())
})

router.post('/', (req, res) => {
    const lessonId = req.body?.lesson_id
    if (!Number.isInteger(lessonId) || lessonId <= 0) {
        return res.status(400).json({
            error: 'Поле lesson_id должно быть положительным целым числом',
        })
    }

    const { title, error } = validateTitle(req.body?.title)
    if (error) {
        return res.status(400).json({ error })
    }

    const rating = req.body?.rating
    if (!isValidRating(rating)) {
        return res.status(400).json({ error: RATING_ERROR })
    }

    if (!selectParent.get(lessonId)) {
        return res
            .status(404)
            .json({ error: `Урок с id=${lessonId} не найден` })
    }

    const { lastInsertRowid } = insertReview.run(lessonId, title, rating)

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
        return res.status(404).json({ error: `Отзыв с id=${id} не найден` })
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

    const row = selectById.get(id)
    if (!row) {
        return res.status(404).json({ error: `Отзыв с id=${id} не найден` })
    }

    const body = req.body ?? {}
    const hasTitle = Object.prototype.hasOwnProperty.call(body, 'title')
    const hasRating = Object.prototype.hasOwnProperty.call(body, 'rating')

    if (!hasTitle && !hasRating) {
        return res
            .status(400)
            .json({ error: 'Передайте хотя бы одно поле: title или rating' })
    }

    if (hasRating && !isValidRating(body.rating)) {
        return res.status(400).json({ error: RATING_ERROR })
    }

    let title = row.title
    if (hasTitle) {
        const result = validateTitle(body.title)
        if (result.error) {
            return res.status(400).json({ error: result.error })
        }
        title = result.title
    }

    const rating = hasRating ? body.rating : row.rating

    updateReview.run(title, rating, id)

    res.json(selectById.get(id))
})

router.delete('/:id', (req, res) => {
    const id = parseId(req.params.id)
    if (id === null) {
        return res.status(400).json({
            error: 'Параметр id должен быть положительным целым числом',
        })
    }

    const { changes } = deleteReview.run(id)
    if (changes === 0) {
        return res.status(404).json({ error: `Отзыв с id=${id} не найден` })
    }

    res.status(204).end()
})

module.exports = router
