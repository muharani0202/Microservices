export class TimeoutError extends Error {
    constructor(serviceName) {
        super(`Timeout saat menghubungi ${serviceName}`)
        this.name = 'TimeoutError'
        this.serviceName = serviceName
        this.statusCode = 504
    }
}

export class UpstreamError extends Error {
    constructor(serviceName, statusCode, message) {
        super(message || `Service ${serviceName} gagal`)
        this.name = 'UpstreamError'
        this.serviceName = serviceName
        this.statusCode = statusCode || 502
    }
}

export class ServiceUnavailableError extends Error {
    constructor(serviceName, message) {
        super(message || `Service ${serviceName} tidak tersedia`)
        this.name = 'ServiceUnavailableError'
        this.serviceName = serviceName
        this.statusCode = 503
    }
}