const express = require('express')
const db = require('../db')

const router = express.Router()

const selectAll = db.prepare(
    'SELECT id, title, created_at FROM brands ORDER BY id',
)
const selectById = db.prepare(
    'SELECT id, title, created_at FROM brands WHERE id = ?',
)
const insertBrand = db.prepare('INSERT INTO brands (title) VALUES (?)')
const updateBrand = db.prepare('UPDATE brands SET title = ? WHERE id = ?')
const deleteBrand = db.prepare('DELETE FROM brands WHERE id = ?')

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

router.get('/', (req, res) => {
    res.json(selectAll.all())
})

router.post('/', (req, res) => {
    const { title, error } = validateTitle(req.body?.title)
    if (error) {
        return res.status(400).json({ error })
    }

    const { lastInsertRowid } = insertBrand.run(title)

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
        return res.status(404).json({ error: `Марка с id=${id} не найдена` })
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
        return res.status(404).json({ error: `Марка с id=${id} не найдена` })
    }

    const { title, error } = validateTitle(req.body?.title)
    if (error) {
        return res.status(400).json({ error })
    }

    updateBrand.run(title, id)

    res.json(selectById.get(id))
})

router.delete('/:id', (req, res) => {
    const id = parseId(req.params.id)
    if (id === null) {
        return res.status(400).json({
            error: 'Параметр id должен быть положительным целым числом',
        })
    }

    const { changes } = deleteBrand.run(id)
    if (changes === 0) {
        return res.status(404).json({ error: `Марка с id=${id} не найдена` })
    }

    res.status(204).end()
})

module.exports = router
