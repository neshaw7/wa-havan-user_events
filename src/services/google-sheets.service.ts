import dotenv from 'dotenv';

dotenv.config();

export interface GoogleSheetsRequestData {
  user_id?: string;
  event_name?: string;
  item_id?: string;
  quantity?: string | number;
  [key: string]: any; // Permite campos adicionais
}

export class GoogleSheetsService {
  private googleSheetsUrl: string;

  constructor() {
    this.googleSheetsUrl = process.env.GOOGLE_SHEETS_URL || '';

    if (!this.googleSheetsUrl) {
      console.warn('⚠️ GOOGLE_SHEETS_URL não configurada no .env');
    }
  }

  /**
   * Processa os dados recebidos e envia para o Google Sheets
   */
  async processAndSend(data: GoogleSheetsRequestData): Promise<any> {
    try {
      console.log('📊 Processando dados para envio ao Google Sheets:', {
        timestamp: new Date().toISOString(),
        fields: Object.keys(data),
      });

      // Validar dados obrigatórios (opcional, dependendo dos requisitos)
      this.validateData(data);

      // Enviar para o Google Sheets
      const response = await this.sendToGoogleSheets(data);

      return {
        success: true,
        originalData: data,
        googleSheetsResponse: response,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      console.error('❌ Erro ao processar dados para Google Sheets:', error);
      throw error;
    }
  }

  /**
   * Envia os dados para o Google Sheets via Apps Script
   */
  private async sendToGoogleSheets(data: GoogleSheetsRequestData): Promise<any> {
    try {
      if (!this.googleSheetsUrl) {
        throw new Error('URL do Google Sheets não está configurada (GOOGLE_SHEETS_URL)');
      }

      // Construir query string a partir dos dados
      const queryParams = this.buildQueryString(data);
      const fullUrl = `${this.googleSheetsUrl}?${queryParams}`;

      console.log(`🔗 Enviando para Google Sheets (POST): ${this.googleSheetsUrl}`);
      console.log(`📋 Parâmetros na URL:`, queryParams);

      // Enviar requisição POST com dados na URL
      const response = await fetch(fullUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        // Google Apps Script pode redirecionar, seguir redirects
        redirect: 'follow',
      });

      // Ler resposta
      const responseText = await response.text();

      console.log(`✅ Google Sheets respondeu com status ${response.status}`);

      // Verificar se a resposta foi bem-sucedida
      if (!response.ok) {
        console.error(`🔴 Google Sheets retornou erro ${response.status}:`, {
          status: response.status,
          statusText: response.statusText,
          body: responseText,
        });

        throw new Error(`Google Sheets request failed with status ${response.status}`);
      }

      // Tentar parsear resposta como JSON, se falhar retornar texto
      let parsedResponse;
      try {
        parsedResponse = JSON.parse(responseText);
      } catch {
        parsedResponse = { text: responseText };
      }

      return {
        status: response.status,
        statusText: response.statusText,
        data: parsedResponse,
      };
    } catch (error) {
      // Tratar erros específicos do fetch
      if (error instanceof TypeError && error.message.includes('fetch')) {
        console.error('🔴 Erro de rede - Verifique se o Google Sheets está acessível');
        throw new Error(`Erro ao conectar com o Google Sheets: ${error.message}`);
      }

      throw error;
    }
  }

  /**
   * Constrói query string a partir do objeto de dados
   */
  private buildQueryString(data: GoogleSheetsRequestData): string {
    const params = new URLSearchParams();

    // Adicionar todos os campos como query parameters
    for (const [key, value] of Object.entries(data)) {
      if (value !== undefined && value !== null) {
        params.append(key, String(value));
      }
    }

    return params.toString();
  }

  /**
   * Valida dados básicos (opcional)
   */
  private validateData(data: GoogleSheetsRequestData): void {
    // Validação básica - ajustar conforme necessário
    if (!data || Object.keys(data).length === 0) {
      throw new Error('Dados vazios não podem ser enviados');
    }

    // Adicionar validações específicas se necessário
    // Por exemplo, se event_name for obrigatório:
    // if (!data.event_name) {
    //   throw new Error('Campo event_name é obrigatório');
    // }
  }
}
