// Konfigurasi port API Gateway
export const PORT = Number(process.env.PORT ?? 8080)

// Konfigurasi timeout
export const PROXY_TIMEOUT_MS = Number(
    process.env.PROXY_TIMEOUT_MS ?? 3000
)

export const UPSTREAM_TIMEOUT_MS = Number(
    process.env.UPSTREAM_TIMEOUT_MS ?? 800
)

// Konfigurasi retry
export const UPSTREAM_RETRIES = Number(
    process.env.UPSTREAM_RETRIES ?? 2
)

export const RETRY_BASE_MS = Number(
    process.env.RETRY_BASE_MS ?? 100
)

export const RETRY_CAP_MS = Number(
    process.env.RETRY_CAP_MS ?? 1000
)

export const REQUEST_BUDGET_MS = Number(
    process.env.REQUEST_BUDGET_MS ?? 2500
)

// Konfigurasi fallback
export const STALE_MAX_MS = Number(
    process.env.STALE_MAX_MS ?? 600000
)

// Alamat microservices
export const PRODUCT_URL =
    process.env.PRODUCT_URL ?? 'http://localhost:3000'

export const CART_URL =
    process.env.CART_URL ?? 'http://localhost:3001'

export const REVIEW_URL =
    process.env.REVIEW_URL ?? 'http://localhost:3002'

export const ORDER_URL =
    process.env.ORDER_URL ?? 'http://localhost:3003'