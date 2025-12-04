import { Request, Response } from 'express';
import { GoogleSheetsService, GoogleSheetsRequestData } from '../services/google-sheets.service';

export class GoogleSheetsController {
  private googleSheetsService: GoogleSheetsService;

  constructor() {
    this.googleSheetsService = new GoogleSheetsService();
  }

  /**
   * Recebe JSON via HTTP Request e redireciona para Google Sheets
   * POST /api/google-sheets
   * Body: { user_id, event_name, item_id, quantity, ... }
   */
  async sendToSheets(req: Request, res: Response): Promise<void> {
    try {
      const requestData: GoogleSheetsRequestData = req.body;

      // Validar se há dados no body
      if (!requestData || Object.keys(requestData).length === 0) {
        res.status(400).json({
          success: false,
          message: 'Dados são obrigatórios no corpo da requisição',
        });
        return;
      }

      console.log('📥 Dados recebidos para Google Sheets:', {
        timestamp: new Date().toISOString(),
        fields: Object.keys(requestData),
        data: requestData,
      });

      // Processar e enviar para o Google Sheets
      const result = await this.googleSheetsService.processAndSend(requestData);

      console.log('✅ Dados enviados ao Google Sheets com sucesso:', {
        timestamp: new Date().toISOString(),
        status: result.googleSheetsResponse?.status,
      });

      res.status(200).json({
        success: true,
        message: 'Dados enviados ao Google Sheets com sucesso',
        result: {
          processed: true,
          googleSheetsResponse: result.googleSheetsResponse?.data,
          timestamp: result.timestamp,
        },
      });
    } catch (error) {
      console.error('❌ Erro ao enviar dados para Google Sheets:', error);

      // Identificar tipo específico do erro
      let errorMessage = 'Erro desconhecido';
      let statusCode = 500;

      if (error instanceof Error) {
        errorMessage = error.message;

        // Tratar erros específicos
        if (error.message.includes('não está configurada')) {
          statusCode = 503; // Service Unavailable
          errorMessage = 'Serviço Google Sheets não configurado';
        } else if (error.message.includes('Erro ao conectar')) {
          statusCode = 502; // Bad Gateway
          errorMessage = 'Erro ao conectar com Google Sheets';
        } else if (error.message.includes('obrigatório')) {
          statusCode = 400; // Bad Request
        }
      }

      res.status(statusCode).json({
        error: true,
        url: `${req.protocol}://${req.get('host')}${req.originalUrl}`,
        statusCode,
        statusMessage: errorMessage,
        message: errorMessage,
        data: {
          originalError: error instanceof Error ? error.message : 'Erro desconhecido',
        },
      });
    }
  }
}
