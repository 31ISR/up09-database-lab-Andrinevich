const express = require("express")
const coursesRouter = require("./routes/courses")
const lessonsRouter = require("./routes/lessons")
const reviewsRouter = require("./routes/reviews")

const app = express()

app.use(express.json())

app.use((req, res, next) => {
    const startedAt = new Date()

    res.on("finish", () => {
        console.log(
            `${startedAt.toISOString()} - ${req.method} ${req.originalUrl} ${res.statusCode}`,
        )
    })

    next()
})

app.get("/api", (req, res) => {
    res.json({ message: "Service is healthy" })
})

app.use("/api/courses", coursesRouter)
app.use("/api/lessons", lessonsRouter)
app.use("/api/reviews", reviewsRouter)

app.use((req, res) => {
    res.status(404).json({ error: `Маршрут ${req.originalUrl} не найден` })
})

app.use((err, req, res, next) => {
    // Битый JSON в теле запроса — это ошибка клиента, а не сервера
    if (err.type === "entity.parse.failed") {
        return res.status(400).json({ error: "Некорректный JSON в теле запроса" })
    }

    console.error(err)
    res.status(500).json({ error: "Внутренняя ошибка сервера" })
})

module.exports = app
