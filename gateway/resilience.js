
const BREAKER_THRESHOLD = Number(
    process.env.BREAKER_THRESHOLD || 5
)

const BREAKER_RESET_MS = Number(
    process.env.BREAKER_RESET_MS || 10000
)

export class CircuitOpenError extends Error {
    constructor(serviceName, retryAfterMs) {
        super(`Circuit breaker untuk ${serviceName} sedang terbuka`)
        this.name = 'CircuitOpenError'
        this.serviceName = serviceName
        this.retryAfterMs = retryAfterMs
    }
}

export function createBreaker(serviceName) {
    let state = 'CLOSED'
    let failures = 0
    let openedAt = null
    let halfOpenInProgress = false

    function recordSuccess() {
        failures = 0
        state = 'CLOSED'
        openedAt = null
        halfOpenInProgress = false
    }

    function recordFailure() {
        failures += 1
        halfOpenInProgress = false

        if (state === 'HALF_OPEN' || failures >= BREAKER_THRESHOLD) {
            state = 'OPEN'
            openedAt = Date.now()
        }
    }

    function getState() {
        if (
            state === 'OPEN' &&
            Date.now() - openedAt >= BREAKER_RESET_MS
        ) {
            state = 'HALF_OPEN'
        }

        return {
            service: serviceName,
            state,
            failures,
            threshold: BREAKER_THRESHOLD,
            resetMs: BREAKER_RESET_MS,
            retryAfterMs:
                state === 'OPEN'
                    ? Math.max(
                        0,
                        BREAKER_RESET_MS - (Date.now() - openedAt)
                    )
                    : 0
        }
    }

    async function execute(operation) {
        const current = getState()

        if (current.state === 'OPEN') {
            throw new CircuitOpenError(
                serviceName,
                current.retryAfterMs
            )
        }

        if (current.state === 'HALF_OPEN') {
            if (halfOpenInProgress) {
                throw new CircuitOpenError(
                    serviceName,
                    BREAKER_RESET_MS
                )
            }

            halfOpenInProgress = true
        }

        try {
            const result = await operation()
            recordSuccess()
            return result
        } catch (error) {
            recordFailure()
            throw error
        }
    }

    return {
        execute,
        recordSuccess,
        recordFailure,
        getState
    }
}
