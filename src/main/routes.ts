import { Router } from 'express';
import { ConfigDebugController } from '../controller/config-debug.controller';
import { GetDocumentController } from '../controller/get-document.controller';
import { PatchDocumentController } from '../controller/patch-document.controller';
import { WebhookController } from '../controller/webhook.controller';
import { GoogleSheetsController } from '../controller/google-sheets.controller';
import { SecurityConfig } from './config/security';
import { AuthMiddleware } from './middleware/auth.middleware';

const router = Router();

// Instanciar controllers
const getDocumentController = new GetDocumentController();
const patchDocumentController = new PatchDocumentController();
const webhookController = new WebhookController();
const configDebugController = new ConfigDebugController();
const googleSheetsController = new GoogleSheetsController();

// === ROTAS PÚBLICAS (sem autenticação) ===

// Rota de health check - PÚBLICO para K8s health checks com rate limiting específico
router.get(
  '/health',
  SecurityConfig.getHealthCheckRateLimit(),
  AuthMiddleware.bypassAuth,
  (_req, res) => {
    res.status(200).json({
      success: true,
      message: 'Servidor funcionando corretamente',
      timestamp: new Date().toISOString(),
    });
  }
);

// Rota para webhook por plataforma - PÚBLICO para receber webhooks externos
// POST /api/webhook/:platform - Receber webhook de diferentes plataformas (shopify, etc)
router.post(
  '/webhook/:platform',
  SecurityConfig.getWebhookRateLimit(),
  AuthMiddleware.bypassAuth,
  (req, res) => webhookController.receiveWebhookByPlatform(req, res)
);

// Rota de status/métricas - PROTEGIDA para monitoramento HAVAN
router.get('/status', AuthMiddleware.validateToken, (req, res) => {
  const getDocService = new (require('../controller/get-document.controller').GetDocumentController)();
  const patchDocService = new (require('../controller/patch-document.controller').PatchDocumentController)();
  
  res.status(200).json({
    success: true,
    system: {
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      timestamp: new Date().toISOString(),
      nodeVersion: process.version,
      environment: process.env.NODE_ENV
    },
    mongodb: {
      uri: process.env.MONGODB_URI?.replace(/\/\/[^@]+@/, '//***:***@'), // Ocultar credenciais
      maxPoolSize: process.env.MONGODB_MAX_POOL_SIZE,
      timeout: process.env.MONGODB_TIMEOUT
    },
    cache: {
      // Estatísticas do cache serão implementadas
      enabled: process.env.ENABLE_MEMORY_CACHE === 'true',
      maxSize: process.env.CACHE_MAX_SIZE,
      ttl: process.env.CACHE_TTL
    },
    rateLimit: {
      apiMax: process.env.API_RATE_LIMIT_MAX,
      webhookMax: process.env.WEBHOOK_RATE_LIMIT_MAX,
      burstLimit: process.env.API_BURST_LIMIT
    }
  });
});

// === ROTAS PROTEGIDAS (requerem autenticação) ===

// Aplicar rate limiting geral para todas as rotas autenticadas
router.use(SecurityConfig.getApiRateLimit());

// Rotas para documentos - PROTEGIDAS
// GET /api/document?documentId=123 - Buscar um documento específico
router.get('/document', AuthMiddleware.validateToken, (req, res) =>
  getDocumentController.getDocument(req, res)
);

// PATCH /api/document?documentId=123 - Atualizar/criar um documento
router.patch('/document', AuthMiddleware.validateToken, (req, res) =>
  patchDocumentController.updateDocument(req, res)
);

// Rota para webhook - PROTEGIDA com rate limiting específico
// POST /api/webhook - Receber webhook e encaminhar para GTM Server
router.post(
  '/webhook',
  SecurityConfig.getWebhookRateLimit(),
  AuthMiddleware.validateToken,
  (req, res) => webhookController.receiveWebhook(req, res)
);

// Rota para Google Sheets - PROTEGIDA com rate limiting específico
// POST /api/google-sheets - Receber JSON e encaminhar para Google Sheets
router.post(
  '/google-sheets',
  SecurityConfig.getWebhookRateLimit(),
  AuthMiddleware.validateToken,
  (req, res) => googleSheetsController.sendToSheets(req, res)
);

// Rotas para configurações de debug - PROTEGIDAS

// GET /api/config-debug/:configId - Buscar configuração específica
router.get(
  '/config-debug/:configId',
  AuthMiddleware.validateToken,
  (req, res) => configDebugController.getConfig(req, res)
);

// PUT /api/config-debug/:configId - Criar ou atualizar configuração
router.put(
  '/config-debug/:configId',
  AuthMiddleware.validateToken,
  (req, res) => configDebugController.setConfig(req, res)
);

// DELETE /api/config-debug/:configId - Deletar configuração
router.delete(
  '/config-debug/:configId',
  AuthMiddleware.validateToken,
  (req, res) => configDebugController.deleteConfig(req, res)
);

export { router };
