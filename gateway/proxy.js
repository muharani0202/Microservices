import {
    UPSTREAM_TIMEOUT_MS,
    PROXY_TIMEOUT_MS,
    REQUEST_BUDGET_MS
} from './config.js'

import { CircuitOpenError } from './resilience.js'

// Proxy request ke microservice dengan Circuit Breaker dan Timeout
export async function proxyWithBreaker(req, res, target, breaker) {
    let upstreamResponse = null

    try {
        upstreamResponse = await breaker.execute(async () => {
            const timeout = Math.min(
                UPSTREAM_TIMEOUT_MS,
                PROXY_TIMEOUT_MS,
                REQUEST_BUDGET_MS
            )

            const headers = new Headers()

            for (const [key, value] of Object.entries(req.headers)) {
                if (
                    ![
                        'host',
                        'connection',
                        'content-length',
                        'authorization',
                        'x-user-id',
                        'x-user-role'
                    ].includes(key.toLowerCase()) &&
                    typeof value === 'string'
                ) {
                    headers.set(key, value)
                }
            }

            if (req.user) {
                headers.set('X-User-Id', String(req.user.id))
                headers.set('X-User-Role', req.user.role)
            }

            const options = {
                method: req.method,
                headers,
                signal: AbortSignal.timeout(timeout)
            }

            if (!['GET', 'HEAD'].includes(req.method)) {
                options.body = JSON.stringify(req.body ?? {})
                headers.set('Content-Type', 'application/json')
            }

            console.log(`Request ${req.originalUrl} ke ${target}`)

            const response = await fetch(
                `${target}${req.originalUrl}`,
                options
            )

            if (response.status >= 500) {
                const error = new Error(
                    `Microservice mengembalikan status ${response.status}`
                )

                error.upstreamResponse = response
                throw error
            }

            return response
        })
    } catch (error) {
        if (error instanceof CircuitOpenError) {
            const retryAfter = Math.max(
                1,
                Math.ceil(error.retryAfterMs / 1000)
            )

            res.setHeader('Retry-After', String(retryAfter))

            return res.status(503).json({
                message: 'Layanan sedang tidak tersedia',
                service: error.serviceName,
                retryAfter
            })
        }

        if (error.upstreamResponse) {
            upstreamResponse = error.upstreamResponse
        } else {
            console.error(
                'Request ke microservice gagal:',
                error.message
            )

            const isTimeout =
                error.name === 'TimeoutError' ||
                error.name === 'AbortError'

            return res.status(isTimeout ? 504 : 502).json({
                message: isTimeout
                    ? 'Request ke microservice melewati batas waktu'
                    : 'Tidak dapat terhubung ke microservice',
                error: error.message
            })
        }
    }

    const responseBody = await upstreamResponse.arrayBuffer()

    upstreamResponse.headers.forEach((value, key) => {
        if (
            ![
                'connection',
                'content-length',
                'content-encoding',
                'transfer-encoding'
            ].includes(key.toLowerCase())
        ) {
            res.setHeader(key, value)
        }
    })

    return res
        .status(upstreamResponse.status)
        .send(Buffer.from(responseBody))
}