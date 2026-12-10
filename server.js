const app = require('./app')
const db = require('./db')

const PORT = process.env.PORT || 3000

const server = app.listen(PORT, () => {
    console.log(`Сервер запущен на ${PORT}`)
})

function shutdown(signal) {
    console.log(`Получен ${signal}, завершаем работу...`)
    server.close(() => {
        db.close()
        console.log('Сервер остановлен, база закрыта')
        process.exit(0)
    })
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))
