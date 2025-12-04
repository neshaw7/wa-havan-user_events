import { Request, Response } from 'express';
import { WebhookService } from '../services/webhook.service';

export class WebhookController {
  private webhookService: WebhookService;

  constructor() {
    this.webhookService = new WebhookService();
  }

  async receiveWebhook(req: Request, res: Response): Promise<void> {
    try {
      const webhookData = req.body;

      if (!webhookData || Object.keys(webhookData).length === 0) {
        res.status(400).json({
          success: false,
          message: 'Dados do webhook são obrigatórios',
        });
        return;
      }

      console.log('📥 Webhook recebido:', {
        timestamp: new Date().toISOString(),
        data: webhookData,
      });

      // Processar o webhook e encaminhar para o GTM Server
      const result = await this.webhookService.processWebhook(webhookData);

      console.log('✅ Webhook processado com sucesso:', {
        timestamp: new Date().toISOString(),
        gtmStatus: result.statusCode,
      });

      res.status(200).json({
        success: true,
        message: 'Webhook processado e encaminhado com sucesso',
        result: {
          processed: true,
          gtmServerResponse: result.gtmResponse,
          timestamp: new Date().toISOString(),
        },
      });
    } catch (error) {
      console.error('❌ Erro detalhado no controller Webhook:', error);

      // Identificar tipo específico do erro
      let errorMessage = 'Erro desconhecido';
      let statusCode = 500;

      if (error instanceof Error) {
        errorMessage = error.message;

        // Tratar erro específico de Bad Gateway
        if (
          error.message.includes('Bad Gateway') ||
          error.message.includes('0.0.0.0:3001')
        ) {
          statusCode = 502;
          errorMessage = 'Erro ao conectar com a API externa';
        }
      }

      // Retornar erro específico (não sempre 200 como antes)
      res.status(statusCode).json({
        error: true,
        url: `${req.protocol}://${req.get('host')}${req.originalUrl}`,
        statusCode,
        statusMessage: errorMessage,
        message: errorMessage,
        data: {
          originalError:
            error instanceof Error ? error.message : 'Erro desconhecido',
          url:
            error && typeof error === 'object' && 'config' in error
              ? (error as any).config?.url
              : undefined,
        },
      });
    }
  }

  async receiveWebhookByPlatform(req: Request, res: Response): Promise<void> {
    try {
      const { platform } = req.params;
      const webhookData = req.body;

      if (!platform) {
        res.status(400).json({
          success: false,
          message: 'Parâmetro platform é obrigatório',
        });
        return;
      }

      if (!webhookData || Object.keys(webhookData).length === 0) {
        res.status(400).json({
          success: false,
          message: 'Dados do webhook são obrigatórios',
        });
        return;
      }

      console.log(`📥 Webhook ${platform.toUpperCase()} recebido:`, {
        timestamp: new Date().toISOString(),
        platform,
        data: webhookData,
      });

      // Processar o webhook com informação da plataforma
      const result = await this.webhookService.processWebhookByPlatform(
        platform,
        webhookData
      );

      console.log(
        `✅ Webhook ${platform.toUpperCase()} processado com sucesso:`,
        {
          timestamp: new Date().toISOString(),
          platform,
          gtmStatus: result.statusCode,
        }
      );

      res.status(200).json({
        success: true,
        message: `Webhook ${platform} processado e encaminhado com sucesso`,
        result: {
          platform,
          processed: true,
          gtmServerResponse: result.gtmResponse,
          timestamp: new Date().toISOString(),
        },
      });
    } catch (error) {
      console.error(
        `❌ Erro detalhado no controller Webhook (${req.params.platform}):`
      );

      // Identificar tipo específico do erro
      let errorMessage = 'Erro desconhecido';
      let statusCode = 500;

      if (error instanceof Error) {
        errorMessage = error.message;

        // Tratar erro específico de Bad Gateway
        if (
          error.message.includes('Bad Gateway') ||
          error.message.includes('0.0.0.0:3001')
        ) {
          statusCode = 502;
          errorMessage = 'Erro ao conectar com a API externa';
        }
      }

      // Retornar erro específico
      res.status(statusCode).json({
        error: true,
        platform: req.params.platform,
        url: `${req.protocol}://${req.get('host')}${req.originalUrl}`,
        statusCode,
        statusMessage: errorMessage,
        message: errorMessage,
        data: {
          originalError:
            error instanceof Error ? error.message : 'Erro desconhecido',
          url:
            error && typeof error === 'object' && 'config' in error
              ? (error as any).config?.url
              : undefined,
        },
      });
    }
  }
}
