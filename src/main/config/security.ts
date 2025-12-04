import { CorsOptions } from 'cors';
import rateLimit, { RateLimitRequestHandler } from 'express-rate-limit';
import { HelmetOptions } from 'helmet';

export class SecurityConfig {
  /**
   * Configuração do CORS
   */
  static getCorsOptions(): CorsOptions {
    return {
      origin: function (
        origin: string | undefined,
        callback: (err: Error | null, allow?: boolean) => void
      ) {
        // Permitir requisições sem origin (ex: mobile apps, Postman, testes)
        if (!origin) return callback(null, true);

        const allowedOrigins = [
          'http://localhost:3000',
          'http://localhost:3001',
          'http://localhost:4200',
          'http://localhost:8080',
          'http://127.0.0.1:3000',
          process.env.FRONTEND_URL,
          process.env.GTM_SERVE_URL,
          ...(process.env.ALLOWED_ORIGINS?.split(',') || []),
        ].filter(Boolean); // Remove valores undefined/null

        // Em desenvolvimento, permitir qualquer origin de localhost
        if (process.env.NODE_ENV === 'development') {
          if (origin.includes('localhost') || origin.includes('127.0.0.1')) {
            return callback(null, true);
          }
        }

        if (allowedOrigins.includes(origin)) {
          callback(null, true);
        } else {
          console.warn(`🚫 CORS bloqueou requisição de: ${origin}`);
          callback(new Error(`CORS: Origin '${origin}' não permitida`), false);
        }
      },
      credentials: true, // Permitir cookies e headers de autenticação
      optionsSuccessStatus: 200, // Para suporte a browsers legados (IE11, etc)
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD'],
      allowedHeaders: [
        'Content-Type',
        'Authorization',
        'X-Requested-With',
        'Accept',
        'Origin',
        'X-API-Key',
        'Cache-Control',
      ],
      exposedHeaders: ['X-Total-Count', 'X-Request-ID'], // Headers que o cliente pode acessar
      maxAge: 86400, // Cache preflight por 24 horas
    };
  }

  /**
   * Configuração do Helmet para segurança
   */
  static getHelmetOptions(): HelmetOptions {
    const directives: any = {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      scriptSrc: ["'self'", "'unsafe-eval'"], // unsafe-eval pode ser necessário para alguns frameworks
      fontSrc: ["'self'", 'https://fonts.gstatic.com'],
      imgSrc: ["'self'", 'data:', 'https:', 'http:'],
      connectSrc: ["'self'", 'https:', 'wss:', 'ws:'],
      mediaSrc: ["'self'"],
      objectSrc: ["'none'"],
      frameSrc: ["'none'"],
    };

    // Adicionar upgradeInsecureRequests apenas em produção
    if (process.env.NODE_ENV === 'production') {
      directives.upgradeInsecureRequests = [];
    }

    return {
      // Configuração do Content Security Policy
      contentSecurityPolicy: {
        directives,
      },
      // Configurações adicionais
      crossOriginEmbedderPolicy: false, // Desabilitar se causar problemas com recursos externos
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      hsts: {
        maxAge: 31536000, // 1 ano
        includeSubDomains: true,
        preload: true,
      },
      noSniff: true,
      frameguard: { action: 'deny' },
      xssFilter: true,
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    };
  }

  /**
   * Lista de IPs confiáveis para proxy reverso
   */
  static getTrustedProxies(): string[] {
    const trustedProxies = process.env.TRUSTED_PROXIES?.split(',') || [];
    return [
      'loopback', // localhost
      'linklocal', // redes locais
      'uniquelocal', // IPv6 unique local addresses
      ...trustedProxies,
    ];
  }

  /**
   * Rate limiting para endpoint /api/health (específico para K8s health checks)
   */
  static getHealthCheckRateLimit(): RateLimitRequestHandler {
    return rateLimit({
      windowMs: 1 * 60 * 1000, // 1 minuto
      max: process.env.NODE_ENV === 'development' ? 200 : 60, // 60 requests/min em prod, 200 em dev
      message: {
        success: false,
        message:
          'Muitas verificações de saúde. Tente novamente em alguns segundos.',
        code: 'HEALTH_RATE_LIMIT_EXCEEDED',
        retryAfter: 60,
      },
      standardHeaders: true,
      legacyHeaders: false,
    });
  }

  /**
   * Rate limiting para APIs HAVAN (otimizado para alto volume externo)
   */
  static getApiRateLimit(): RateLimitRequestHandler {
    const windowMs = parseInt(process.env.API_RATE_LIMIT_WINDOW_MS || '900000'); // 15 minutos
    const maxRequests = parseInt(
      process.env.API_RATE_LIMIT_MAX ||
        (process.env.NODE_ENV === 'development' ? '50000' : '100000')
    ); // 100k req/15min = ~6.6k req/min

    return rateLimit({
      windowMs,
      max: maxRequests,
      message: {
        success: false,
        message:
          'Limite de requisições HAVAN excedido. Tente novamente em alguns minutos.',
        code: 'API_RATE_LIMIT_EXCEEDED',
        retryAfter: `${Math.ceil(windowMs / 60000)} minutos`,
        timestamp: new Date().toISOString(),
      },
      standardHeaders: true,
      legacyHeaders: false,
      skip: () => process.env.DISABLE_API_RATE_LIMIT === 'true',
    });
  }

  /**
   * Rate limiting para webhooks HAVAN (múltiplas lojas simultâneas)
   */
  static getWebhookRateLimit(): RateLimitRequestHandler {
    const windowMs = parseInt(
      process.env.WEBHOOK_RATE_LIMIT_WINDOW_MS || '300000'
    ); // 5 minutos
    const maxRequests = parseInt(
      process.env.WEBHOOK_RATE_LIMIT_MAX ||
        (process.env.NODE_ENV === 'development' ? '25000' : '50000')
    ); // 50k webhooks/5min = ~10k/min

    return rateLimit({
      windowMs,
      max: maxRequests,
      message: {
        success: false,
        message: 'Limite de webhooks HAVAN excedido. Sistema em proteção.',
        code: 'WEBHOOK_RATE_LIMIT_EXCEEDED',
        retryAfter: `${Math.ceil(windowMs / 60000)} minutos`,
        timestamp: new Date().toISOString(),
      },
      standardHeaders: true,
      legacyHeaders: false,
      skip: () => process.env.DISABLE_WEBHOOK_RATE_LIMIT === 'true',
    });
  }
}
