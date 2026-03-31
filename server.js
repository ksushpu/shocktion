require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const { Pool } = require('pg');
const Redis = require('ioredis');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const cors = require('cors');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });
const AUCTION_DURATION_MINUTES = 10;

// Настройки БД и Redis
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const redis = new Redis(process.env.REDIS_URL);
const JWT_SECRET = process.env.JWT_SECRET || 'top-secret';

app.use(cors());
app.use(express.json());

// --- DB BOOTSTRAP (dev-friendly) ---
async function ensureSchemaAndAdmin() {
    // Create tables if missing (minimal), then "upgrade" columns if needed.
    await pool.query(`
        CREATE TABLE IF NOT EXISTS users (
            id SERIAL PRIMARY KEY,
            username TEXT UNIQUE NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL
        )
    `);
    await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'user'`);
    await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`);

    await pool.query(`
        CREATE TABLE IF NOT EXISTS lots (
            id SERIAL PRIMARY KEY,
            seller_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            title TEXT NOT NULL,
            description TEXT NOT NULL,
            starting_price NUMERIC NOT NULL,
            current_price NUMERIC NOT NULL,
            min_bid_step NUMERIC NOT NULL DEFAULT 50,
            start_time TIMESTAMPTZ,
            end_time TIMESTAMPTZ NOT NULL,
            images TEXT,
            status TEXT,
            created_at TIMESTAMPTZ
        )
    `);
    await pool.query(`ALTER TABLE lots ADD COLUMN IF NOT EXISTS start_time TIMESTAMPTZ NOT NULL DEFAULT NOW()`);
    await pool.query(`ALTER TABLE lots ADD COLUMN IF NOT EXISTS images TEXT`);
    await pool.query(`ALTER TABLE lots ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'pending'`);
    await pool.query(`ALTER TABLE lots ADD COLUMN IF NOT EXISTS category TEXT`);
    await pool.query(`ALTER TABLE lots ADD COLUMN IF NOT EXISTS rejection_reason TEXT`);
    await pool.query(`ALTER TABLE lots ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`);

    await pool.query(`
        CREATE TABLE IF NOT EXISTS bids (
            id SERIAL PRIMARY KEY,
            lot_id INTEGER NOT NULL REFERENCES lots(id) ON DELETE CASCADE,
            user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            amount NUMERIC NOT NULL,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
    `);

    // Normalize legacy active lots that still have old long durations.
    // Active lot lifetime must be exactly 10 minutes from start_time.
    await pool.query(`
        UPDATE lots
        SET
            start_time = COALESCE(start_time, NOW()),
            end_time = COALESCE(start_time, NOW()) + INTERVAL '10 minutes'
        WHERE status = 'active'
          AND (
            start_time IS NULL
            OR end_time IS NULL
            OR end_time > COALESCE(start_time, NOW()) + INTERVAL '10 minutes'
            OR end_time < COALESCE(start_time, NOW())
          )
    `);

    // Create admin user (login: admin, password: admin)
    const existingAdmin = (await pool.query(
        "SELECT id, role FROM users WHERE username = $1 OR email = $2 LIMIT 1",
        ['admin', 'admin@internal.com']
    )).rows[0];

    if (!existingAdmin) {
        const hash = await bcrypt.hash('admin', 10);
        await pool.query(
            "INSERT INTO users (username, email, password_hash, role) VALUES ($1, $2, $3, 'admin')",
            ['admin', 'admin@internal.com', hash]
        );
        console.log("Admin user created. Login: admin / Password: admin");
    } else if (existingAdmin.role !== 'admin') {
        await pool.query("UPDATE users SET role = 'admin' WHERE id = $1", [existingAdmin.id]);
        console.log("Existing admin account role upgraded to admin.");
    }
}

// --- MIDDLEWARES ---
const auth = (req, res, next) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'No token provided' });
    try {
        req.user = jwt.verify(token, JWT_SECRET);
        next();
    } catch (e) { 
        res.status(401).json({ error: 'Invalid token' }); 
    }
};

const requireAdmin = (req, res, next) => {
    if (req.user?.role !== 'admin') return res.status(403).json({ error: 'Admin only' });
    next();
};

// --- AUTH API ---

// Исправленный роут регистрации
app.post('/api/auth/register', async (req, res) => {
    try {
        const { login, password } = req.body; // Получаем только то, что нужно

        if (!login || !password) {
            return res.status(400).json({ error: 'Логин и пароль обязательны' });
        }

        const hash = await bcrypt.hash(password, 10);
        
        const result = await pool.query(
            // Генерируем фейковый email на основе логина, чтобы не нарушать структуру БД
            'INSERT INTO users (username, email, password_hash) VALUES ($1, $2, $3) RETURNING id, username as login',
            [login, `${login}@internal.com`, hash]
        );
        
        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error("ОШИБКА РЕГИСТРАЦИИ:", err.message);
        if (err.code === '23505') {
            return res.status(400).json({ error: 'Этот логин уже занят' });
        }
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

app.post('/api/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        // Ищем либо по email, либо по username (логину)
        const user = (await pool.query('SELECT * FROM users WHERE email = $1 OR username = $1', [email])).rows[0];
        
        if (user && await bcrypt.compare(password, user.password_hash)) {
            const accessToken = jwt.sign(
                { id: user.id, username: user.username, role: user.role }, 
                JWT_SECRET, 
                { expiresIn: '24h' }
            );
            return res.json({ 
                accessToken, 
                user: { id: user.id, login: user.username, role: user.role } 
            });
        }
        res.status(401).json({ error: 'Неверный логин или пароль' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

// --- LOTS API ---

app.get('/api/lots', async (req, res) => {
    try {
        const limit = req.query.limit || 50;
        const result = await pool.query(
            `
            SELECT 
                l.*,
                u.username AS seller_username
            FROM lots l
            JOIN users u ON u.id = l.seller_id
            WHERE l.status = $1
            ORDER BY l.created_at DESC
            LIMIT $2
            `,
            ['active', limit]
        );
        res.json(result.rows.map(r => ({
            ...r,
            createdBy: r.seller_username
        })));
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/lots', auth, async (req, res) => {
    const { title, description, startingPrice, minBidStep, endTime, images } = req.body;
    try {
        const result = await pool.query(
            `INSERT INTO lots (seller_id, title, description, starting_price, current_price, min_bid_step, start_time, end_time, images, status) 
             VALUES ($1, $2, $3, $4, $4, $5, NOW(), $6, $7, $8) RETURNING *`,
            [req.user.id, title, description, startingPrice, minBidStep || 50, endTime, JSON.stringify(images), 'pending']
        );
        const createdLot = result.rows[0];

        // Уведомление создателю: "лот создан, ожидайте подтверждения"
        io.emit('notification', {
            userLogin: req.user.username,
            type: 'pending_approval',
            data: {
                auctionTitle: createdLot.title,
                message: `Лот "${createdLot.title}" создан и ожидает подтверждения администратора`
            }
        });

        // Сообщаем админам/клиентам, что список заявок изменился
        io.emit('pending_created', { lotId: createdLot.id });

        res.status(201).json(createdLot);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
});

// --- ADMIN LOTS MODERATION API ---
app.get('/api/admin/lots/pending', auth, requireAdmin, async (req, res) => {
    try {
        const result = await pool.query(
            `
            SELECT 
                l.*,
                u.username AS seller_username
            FROM lots l
            JOIN users u ON u.id = l.seller_id
            WHERE l.status = 'pending'
            ORDER BY l.created_at DESC
            `
        );

        res.json(result.rows.map(r => ({
            ...r,
            createdBy: r.seller_username
        })));
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.patch('/api/admin/lots/:id/approve', auth, requireAdmin, async (req, res) => {
    const lotId = req.params.id;
    const { title, description, category } = req.body || {};
    try {
        const sellerRow = (await pool.query(
            `SELECT u.username AS seller_username
             FROM lots l JOIN users u ON u.id = l.seller_id
             WHERE l.id = $1`,
            [lotId]
        )).rows[0];

        const result = await pool.query(
            `
            UPDATE lots
            SET 
                status = 'active',
                start_time = NOW(),
                end_time = NOW() + INTERVAL '10 minutes',
                title = COALESCE($2, title),
                description = COALESCE($3, description),
                category = COALESCE($4, category),
                rejection_reason = NULL
            WHERE id = $1 AND status = 'pending'
            RETURNING *
            `,
            [lotId, title ?? null, description ?? null, category ?? null]
        );
        if (!result.rows[0]) return res.status(404).json({ error: 'Pending lot not found' });

        // Уведомление создателю: опубликовано
        if (sellerRow?.seller_username) {
            io.emit('notification', {
                userLogin: sellerRow.seller_username,
                type: 'approved',
                data: {
                    auctionTitle: result.rows[0].title,
                    message: `Лот "${result.rows[0].title}" опубликован!`
                }
            });
        }

        // Обновление заявок у админа
        io.emit('pending_created', { lotId: Number(lotId) });

        res.json({ success: true, lot: result.rows[0] });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.patch('/api/admin/lots/:id/reject', auth, requireAdmin, async (req, res) => {
    const lotId = req.params.id;
    const { reason } = req.body || {};
    if (!reason || !String(reason).trim()) return res.status(400).json({ error: 'Reason is required' });
    try {
        const sellerRow = (await pool.query(
            `SELECT u.username AS seller_username, l.title
             FROM lots l JOIN users u ON u.id = l.seller_id
             WHERE l.id = $1`,
            [lotId]
        )).rows[0];

        const result = await pool.query(
            `
            UPDATE lots
            SET status = 'rejected', rejection_reason = $2
            WHERE id = $1 AND status = 'pending'
            RETURNING *
            `,
            [lotId, String(reason)]
        );
        if (!result.rows[0]) return res.status(404).json({ error: 'Pending lot not found' });

        // Уведомление создателю: отклонено (с причиной)
        if (sellerRow?.seller_username) {
            const auctionTitle = sellerRow.title || result.rows[0].title;
            io.emit('notification', {
                userLogin: sellerRow.seller_username,
                type: 'rejected',
                data: {
                    auctionTitle,
                    reason: String(reason),
                    message: `Лот "${auctionTitle}" отклонен`
                }
            });
        }

        // Обновление заявок у админа
        io.emit('pending_created', { lotId: Number(lotId) });

        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/admin/lots/:id', auth, requireAdmin, async (req, res) => {
    const lotId = Number(req.params.id);
    if (!Number.isInteger(lotId)) return res.status(400).json({ error: 'Invalid lot id' });
    try {
        await pool.query('BEGIN');
        await pool.query('DELETE FROM bids WHERE lot_id = $1', [lotId]);
        const deleted = await pool.query(
            `DELETE FROM lots
             WHERE id = $1
             RETURNING id, title`,
            [lotId]
        );
        if (!deleted.rows[0]) {
            await pool.query('ROLLBACK');
            return res.status(404).json({ error: 'Lot not found' });
        }
        await pool.query('COMMIT');

        io.emit('auction_deleted', { lotId: deleted.rows[0].id, title: deleted.rows[0].title });
        io.emit('pending_created', { lotId: deleted.rows[0].id });
        res.json({ success: true, lotId: deleted.rows[0].id });
    } catch (err) {
        await pool.query('ROLLBACK');
        res.status(500).json({ error: err.message });
    }
});

// --- BIDS API ---

app.post('/api/bids', auth, async (req, res) => {
    const { lotId, amount } = req.body;
    const lockKey = `lock:lot:${lotId}`;

    // Защита от Race Condition
    const acquired = await redis.set(lockKey, 'lock', 'NX', 'EX', 5);
    if (!acquired) return res.status(429).json({ error: 'Попробуйте еще раз' });

    try {
        const lot = (await pool.query('SELECT * FROM lots WHERE id = $1', [lotId])).rows[0];
        if (!lot || lot.status !== 'active') throw new Error('Лот недоступен');
        if (amount < Number(lot.current_price) + Number(lot.min_bid_step)) {
            throw new Error(`Ставка слишком низкая. Минимум: ${Number(lot.current_price) + Number(lot.min_bid_step)}`);
        }

        // Запись ставки и обновление цены
        await pool.query('BEGIN');
        await pool.query('UPDATE lots SET current_price = $1 WHERE id = $2', [amount, lotId]);
        await pool.query('INSERT INTO bids (lot_id, user_id, amount) VALUES ($1, $2, $3)', [lotId, req.user.id, amount]);
        await pool.query('COMMIT');

        // Отправка через сокеты всем
        io.emit('new_bid', { lotId, amount, bidder: req.user.username });

        res.json({ success: true, newPrice: amount });
    } catch (err) {
        await pool.query('ROLLBACK');
        res.status(400).json({ error: err.message });
    } finally {
        await redis.del(lockKey);
    }
});

// --- WEB SOCKETS ---
io.on('connection', (socket) => {
    console.log('User connected:', socket.id);
    socket.on('disconnect', () => console.log('User disconnected'));
});

// Автозавершение аукционов раз в секунду (почти моментально после истечения времени)
setInterval(async () => {
    try {
        const expiredLots = await pool.query(
            `
            WITH closed AS (
                UPDATE lots
                SET status = 'ended'
                WHERE end_time <= NOW() AND status = 'active'
                RETURNING id, title
            )
            SELECT 
                c.id,
                c.title,
                u.username AS winner_username
            FROM closed c
            LEFT JOIN LATERAL (
                SELECT b.user_id
                FROM bids b
                WHERE b.lot_id = c.id
                ORDER BY b.amount DESC, b.created_at ASC
                LIMIT 1
            ) wb ON TRUE
            LEFT JOIN users u ON u.id = wb.user_id
            `
        );
        expiredLots.rows.forEach(lot => {
            if (lot.winner_username) {
                io.emit('notification', {
                    userLogin: lot.winner_username,
                    type: 'won',
                    data: {
                        auctionTitle: lot.title,
                        message: `Вы победили в лоте "${lot.title}"`
                    }
                });
            }
            io.emit('auction_ended', { lotId: lot.id, title: lot.title, winner: lot.winner_username || null });
            console.log(`Lot ${lot.id} (${lot.title}) closed.`);
        });
    } catch (err) {
        console.error('Cron error:', err);
    }
}, 1000);

const PORT = process.env.PORT || 5000;
ensureSchemaAndAdmin()
    .then(() => {
        server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
    })
    .catch((err) => {
        console.error('DB bootstrap error:', err);
        process.exit(1);
    });