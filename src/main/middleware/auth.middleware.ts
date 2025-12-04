import * as crypto from 'crypto';
import { NextFunction, Request, Response } from 'express';

interface AuthenticatedRequest extends Request {
  isAuthenticated?: boolean;
  tokenInfo?: {
    valid: boolean;
    source: 'header' | 'query' | 'body';
    type: 'api_token';
  };
}

export class AuthMiddleware {
  /**
   * Compara tokens de forma segura contra timing attacks
   * Usa crypto.timingSafeEqual para comparação em tempo constante
   */
  private static secureTokenCompare(
    providedToken: string,
    expectedToken: string
  ): boolean {
    try {
      if (providedToken.length !== expectedToken.length) {
        return false;
      }

      const providedBuffer = Buffer.from(providedToken, 'utf8');
      const expectedBuffer = Buffer.from(expectedToken, 'utf8');

      return crypto.timingSafeEqual(providedBuffer, expectedBuffer);
    } catch (error) {
      console.error('Erro na comparação segura de tokens:', error);
      return false;
    }
  }

  /**
   * Middleware de autenticação simples com API Token
   */
  static validateToken(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): void {
    const apiToken = process.env.API_TOKEN;

    if (!apiToken) {
      console.error('🚨 API_TOKEN não configurado - bloqueando acesso');
      res.status(500).json({
        success: false,
        message: 'Serviço indisponível - configuração de segurança pendente',
        code: 'AUTH_CONFIG_MISSING',
      });
      return;
    }

    let token: string | undefined;
    let source: 'header' | 'query' | 'body' = 'header';

    // 1. Verificar header Authorization (Bearer token)
    const authHeader = req.get('Authorization');
    if (authHeader) {
      if (authHeader.startsWith('Bearer ')) {
        token = authHeader.substring(7);
        source = 'header';
      } else {
        res.status(401).json({
          success: false,
          message:
            'Formato de Authorization header inválido. Use: Bearer <token>',
          code: 'AUTH_HEADER_INVALID_FORMAT',
        });
        return;
      }
    }

    // 2. Se não encontrou no header, verificar query parameter
    if (!token && req.query.token) {
      token = req.query.token as string;
      source = 'query';
    }

    // 3. Se não encontrou na query, verificar body (para POST/PATCH)
    if (!token && req.body?.token) {
      token = req.body.token;
      source = 'body';
    }

    // 4. Se não encontrou token em lugar nenhum
    if (!token) {
      res.status(401).json({
        success: false,
        message: 'Token de acesso requerido',
        code: 'AUTH_TOKEN_MISSING',
        details:
          'Forneça o token via Authorization header (Bearer), query parameter (?token=) ou body',
      });
      return;
    }

    // 5. Validar API Token
    if (AuthMiddleware.secureTokenCompare(token, apiToken)) {
      req.isAuthenticated = true;
      req.tokenInfo = { valid: true, source, type: 'api_token' };
      console.log(
        `✅ Acesso autorizado via API Token - IP: ${req.ip} - Source: ${source}`
      );
      return next();
    }

    // 6. Token inválido
    console.warn(
      `🚨 Tentativa de acesso com token inválido - IP: ${
        req.ip
      } - UA: ${req.get('User-Agent')} - Source: ${source}`
    );

    res.status(401).json({
      success: false,
      message: 'Token de acesso inválido',
      code: 'AUTH_TOKEN_INVALID',
    });
    return;
  }

  /**
   * Middleware para rotas que devem ser públicas (bypass auth)
   * Usado para rotas como /api/health
   */
  static bypassAuth(
    req: AuthenticatedRequest,
    _res: Response,
    next: NextFunction
  ): void {
    req.isAuthenticated = false;
    next();
  }

  /**
   * Middleware opcional que permite tanto acesso público quanto autenticado
   */
  static optionalAuth(
    req: AuthenticatedRequest,
    _res: Response,
    next: NextFunction
  ): void {
    const apiToken = process.env.API_TOKEN;

    if (!apiToken) {
      req.isAuthenticated = false;
      return next();
    }

    let token: string | undefined;
    let source: 'header' | 'query' | 'body' = 'header';

    const authHeader = req.get('Authorization');
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7);
    } else if (req.query.token) {
      token = req.query.token as string;
      source = 'query';
    } else if (req.body?.token) {
      token = req.body.token;
      source = 'body';
    }

    if (token && AuthMiddleware.secureTokenCompare(token, apiToken)) {
      req.isAuthenticated = true;
      req.tokenInfo = { valid: true, source, type: 'api_token' };
      console.log(
        `✅ Acesso autenticado opcional via API Token - IP: ${req.ip} - Source: ${source}`
      );
    } else {
      req.isAuthenticated = false;
      if (token) {
        console.warn(`⚠️  Token inválido em auth opcional - IP: ${req.ip}`);
      }
    }

    next();
  }
}

export type { AuthenticatedRequest };
