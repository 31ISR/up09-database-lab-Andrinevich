const express = require('express')
const db = require('../db')

const router = express.Router()

const selectAll = db.prepare(
    'SELECT id, brand_id, title, in_stock, created_at FROM cars ORDER BY id',
)
const selectById = db.prepare(
    'SELECT id, brand_id, title, in_stock, created_at FROM cars WHERE id = ?',
)
const insertCar = db.prepare(
    'INSERT INTO cars (brand_id, title) VALUES (?, ?)',
)
const updateCar = db.prepare(
    'UPDATE cars SET title = ?, in_stock = ? WHERE id = ?',
)
const deleteCar = db.prepare('DELETE FROM cars WHERE id = ?')
const selectParent = db.prepare('SELECT id FROM brands WHERE id = ?')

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

const serialize = (row) => ({ ...row, in_stock: Boolean(row.in_stock) })

router.get('/', (req, res) => {
    res.json(selectAll.all().map(serialize))
})

router.post('/', (req, res) => {
    const brandId = req.body?.brand_id
    if (!Number.isInteger(brandId) || brandId <= 0) {
        return res.status(400).json({
            error: 'Поле brand_id должно быть положительным целым числом',
        })
    }

    const { title, error } = validateTitle(req.body?.title)
    if (error) {
        return res.status(400).json({ error })
    }

    if (!selectParent.get(brandId)) {
        return res
            .status(404)
            .json({ error: `Марка с id=${brandId} не найдена` })
    }

    const { lastInsertRowid } = insertCar.run(brandId, title)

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
        return res.status(404).json({ error: `Машина с id=${id} не найдена` })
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
        return res.status(404).json({ error: `Машина с id=${id} не найдена` })
    }

    const body = req.body ?? {}
    const hasTitle = Object.prototype.hasOwnProperty.call(body, 'title')
    const hasInStock = Object.prototype.hasOwnProperty.call(body, 'in_stock')

    if (!hasTitle && !hasInStock) {
        return res
            .status(400)
            .json({ error: 'Передайте хотя бы одно поле: title или in_stock' })
    }

    if (hasInStock && typeof body.in_stock !== 'boolean') {
        return res
            .status(400)
            .json({ error: 'Поле in_stock должно быть boolean (true или false)' })
    }

    let title = row.title
    if (hasTitle) {
        const result = validateTitle(body.title)
        if (result.error) {
            return res.status(400).json({ error: result.error })
        }
        title = result.title
    }

    const inStock = hasInStock ? (body.in_stock ? 1 : 0) : row.in_stock

    updateCar.run(title, inStock, id)

    res.json(serialize(selectById.get(id)))
})

router.delete('/:id', (req, res) => {
    const id = parseId(req.params.id)
    if (id === null) {
        return res.status(400).json({
            error: 'Параметр id должен быть положительным целым числом',
        })
    }

    const { changes } = deleteCar.run(id)
    if (changes === 0) {
        return res.status(404).json({ error: `Машина с id=${id} не найдена` })
    }

    res.status(204).end()
})

module.exports = router
