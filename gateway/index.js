
import express from 'express'
import cors from 'cors'

import {
    authenticate,
    login,
    rejectUnauthenticated
} from './auth.js'

import { authorize } from './policy.js'
import { createBreaker } from './resilience.js'

import {
    PORT,
    PRODUCT_URL,
    CART_URL,
    REVIEW_URL,
    ORDER_URL,
    STALE_MAX_MS
} from './config.js'

import { fetchWithRetry } from './upstream.js'
import { proxyWithBreaker } from './proxy.js'

// Cache katalog terakhir yang berhasil diambil
let lastGood = null

// Circuit Breaker untuk setiap microservice
const breakers = {
    product: createBreaker('product-service'),
    cart: createBreaker('cart-service'),
    review: createBreaker('review-service'),
    order: createBreaker('order-service')
}

// Inisialisasi Express
const app = express()

app.use(cors())
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// ==========================================
// AUTHENTICATION
// ==========================================

// Login menggunakan JWT
app.post('/auth/login', login)

// Mengambil profil pengguna berdasarkan token
app.get('/auth/me', authenticate, (req, res) => {
    if (!req.user) {
        return rejectUnauthenticated(req, res)
    }

    return res.json({
        message: 'Berhasil mengambil profil',
        data: req.user
    })
})

// ==========================================
// AGGREGATION DAN FALLBACK
// ==========================================

// Mengambil produk beserta rating
app.get('/catalog', async (req, res) => {
    const degraded = new Set()

    try {
        // Mengambil data produk dengan Retry
        const productResponse = await fetchWithRetry(
            `${PRODUCT_URL}/products`,
            breakers.product
        )

        if (!productResponse.ok) {
            throw new Error('Product service error')
        }

        const { data: products } = await productResponse.json()

        // Menggabungkan produk dan rating
        const catalog = await Promise.all(
            products.map(async (product) => {
                try {
                    const reviewResponse = await fetchWithRetry(
                        `${REVIEW_URL}/reviews/product/${product.id}`,
                        breakers.review
                    )

                    if (!reviewResponse.ok) {
                        throw new Error('Review service error')
                    }

                    const { data } = await reviewResponse.json()

                    return {
                        ...product,
                        rating: data.summary
                    }

                } catch (error) {
                    console.error(
                        'Review service gagal:',
                        error.message
                    )

                    degraded.add('review-service')

                    return {
                        ...product,
                        rating: null
                    }
                }
            })
        )

        // Menyimpan katalog terakhir yang berhasil
        lastGood = {
            data: catalog,
            timestamp: Date.now()
        }

        return res.json({
            message: 'Berhasil mengambil katalog',
            data: catalog,
            meta: {
                stale: false,
                degraded: [...degraded]
            }
        })

    } catch (error) {
        console.error('Catalog error:', error.message)

        // Memeriksa ketersediaan cache
        if (
            lastGood &&
            Date.now() - lastGood.timestamp <= STALE_MAX_MS
        ) {
            console.log(
                'Fallback: menggunakan katalog dari cache'
            )

            res.set('X-Cache', 'stale')

            return res.json({
                message: 'Berhasil mengambil katalog dari cache',
                data: lastGood.data,
                meta: {
                    stale: true,
                    degraded: ['product-service']
                }
            })
        }

        return res.status(503).json({
            message: 'Product service tidak tersedia dan cache tidak ditemukan',
            meta: {
                stale: false,
                degraded: ['product-service']
            }
        })
    }
})

// ==========================================
// AUTHORIZATION
// ==========================================

// Request berikutnya harus menggunakan autentikasi
app.use(authenticate)
app.use(authorize)

// ==========================================
// CIRCUIT BREAKER STATUS
// ==========================================

// Melihat kondisi Circuit Breaker (khusus admin)
app.get('/health/circuits', (req, res) => {
    return res.json({
        message: 'Status Circuit Breaker',
        data: Object.fromEntries(
            Object.entries(breakers).map(([name, breaker]) => [
                name,
                breaker.getState()
            ])
        )
    })
})

// ==========================================
// ROUTING MICROSERVICES
// ==========================================

// Daftar layanan dan Circuit Breaker masing-masing
const routes = {
    '/products': {
        target: PRODUCT_URL,
        breaker: breakers.product
    },
    '/carts': {
        target: CART_URL,
        breaker: breakers.cart
    },
    '/reviews': {
        target: REVIEW_URL,
        breaker: breakers.review
    },
    '/orders': {
        target: ORDER_URL,
        breaker: breakers.order
    }
}

// Meneruskan request melalui Proxy
for (const [path, config] of Object.entries(routes)) {
    app.use(path, (req, res, next) => {
        proxyWithBreaker(
            req,
            res,
            config.target,
            config.breaker
        ).catch(next)
    })
}

// ==========================================
// ERROR HANDLING
// ==========================================

app.use((error, req, res, next) => {
    if (error.type === 'entity.parse.failed') {
        return res.status(400).json({
            message: 'Body request harus berupa JSON yang valid'
        })
    }

    console.error(error)

    if (!res.headersSent) {
        return res.status(500).json({
            message: 'Terjadi kesalahan di gateway'
        })
    }

    return next(error)
})

// ==========================================
// MENJALANKAN API GATEWAY
// ==========================================

app.listen(PORT, (error) => {
    if (error) {
        console.error(
            `Gateway gagal berjalan: ${error.message}`
        )

        process.exit(1)
    }

    console.log(`Gateway di http://localhost:${PORT}`)
})
