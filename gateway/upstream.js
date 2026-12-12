import {
    UPSTREAM_TIMEOUT_MS,
    UPSTREAM_RETRIES,
    RETRY_BASE_MS,
    RETRY_CAP_MS,
    REQUEST_BUDGET_MS
} from './config.js'

import {
    TimeoutError,
    UpstreamError
} from './failures.js'

import { CircuitOpenError } from './resilience.js'

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms))
}

function isRetryableStatus(status) {
    return [408, 429, 502, 503, 504].includes(status)
}

// Timeout berada di dalam Circuit Breaker
async function attempt(url, breaker) {
    return breaker.execute(async () => {
        const timeout = Math.min(
            UPSTREAM_TIMEOUT_MS,
            REQUEST_BUDGET_MS
        )

        try {
            const response = await fetch(url, {
    method: 'GET',
    signal: AbortSignal.timeout(timeout)
})

if (response.status >= 500) {
    const error = new UpstreamError(
        new URL(url).hostname,
        response.status,
        `Microservice mengembalikan status ${response.status}`
    )

    error.upstreamResponse = response
    throw error
}

return response
        } catch (error) {
            if (
                error.name === 'TimeoutError' ||
                error.name === 'AbortError'
            ) {
                throw new TimeoutError(
                    new URL(url).hostname
                )
            }

            throw error
        }
    })
}

// Retry membungkus Circuit Breaker dan Timeout
export async function fetchWithRetry(url, breaker) {
    const startTime = Date.now()
    const deadline = startTime + REQUEST_BUDGET_MS

    let lastResponse = null
    let lastError = null

    for (
        let retry = 0;
        retry <= UPSTREAM_RETRIES;
        retry++
    ) {
        const remainingBudget = deadline - Date.now()

        console.log(
            `Retry ${retry + 1}/${UPSTREAM_RETRIES + 1} untuk ${url}`
        )

        if (remainingBudget <= 0) {
            break
        }

        try {
            const response = await attempt(url, breaker)

            lastResponse = response

            if (
                !isRetryableStatus(response.status) ||
                retry === UPSTREAM_RETRIES
            ) {
                return response
            }
        } catch (error) {
            if (error instanceof CircuitOpenError) {
                throw error
            }

            lastError = error
            if (error.upstreamResponse) {
    lastResponse = error.upstreamResponse

    if (
        !isRetryableStatus(lastResponse.status) ||
        retry === UPSTREAM_RETRIES
    ) {
        return lastResponse
    }
}

            if (retry === UPSTREAM_RETRIES) {
                throw error
            }

            if (
                error instanceof UpstreamError &&
                !isRetryableStatus(error.statusCode)
            ) {
                throw error
            }
        }

        const exponentialDelay = Math.min(
            RETRY_CAP_MS,
            RETRY_BASE_MS * Math.pow(2, retry)
        )

        const jitter =
            exponentialDelay * (0.5 + Math.random())

        const remaining = deadline - Date.now()

        if (remaining <= 0) {
            break
        }

        await sleep(Math.min(jitter, remaining))
    }

    if (lastResponse) {
        return lastResponse
    }

    throw lastError || new Error(
        'Batas waktu retry telah habis'
    )
}