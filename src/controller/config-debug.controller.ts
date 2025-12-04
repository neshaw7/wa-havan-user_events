import { Request, Response } from 'express';
import { ConfigDebugService } from '../services/config-debug.service';

export class ConfigDebugController {
  private configDebugService: ConfigDebugService;

  constructor() {
    this.configDebugService = new ConfigDebugService();
  }

  async getConfig(req: Request, res: Response): Promise<void> {
    try {
      const { configId } = req.params;

      if (!configId) {
        res.status(400).json({
          success: false,
          message: 'configId é obrigatório'
        });
        return;
      }

      const value = await this.configDebugService.getConfigValue(configId);

      if (!value) {
        res.status(404).json({
          success: false,
          message: 'Configuração não encontrada'
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: {
          _id: configId,
          value
        }
      });
    } catch (error) {
      console.error('Erro no controller ConfigDebug (getConfig):', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      });
    }
  }

  async setConfig(req: Request, res: Response): Promise<void> {
    try {
      const { configId } = req.params;
      const { value, description, url } = req.body;

      if (!configId) {
        res.status(400).json({
          success: false,
          message: 'configId é obrigatório'
        });
        return;
      }

      if (!value || typeof value !== 'string') {
        res.status(400).json({
          success: false,
          message: 'value é obrigatório e deve ser uma string'
        });
        return;
      }

      const config = await this.configDebugService.setConfigValue(configId, value, description, url);

      if (!config) {
        res.status(500).json({
          success: false,
          message: 'Erro ao salvar configuração'
        });
        return;
      }

      res.status(200).json({
        success: true,
        message: 'Configuração salva com sucesso',
        data: config
      });
    } catch (error) {
      console.error('Erro no controller ConfigDebug (setConfig):', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      });
    }
  }

  async deleteConfig(req: Request, res: Response): Promise<void> {
    try {
      const { configId } = req.params;

      if (!configId) {
        res.status(400).json({
          success: false,
          message: 'configId é obrigatório'
        });
        return;
      }

      const deleted = await this.configDebugService.deleteConfig(configId);

      if (!deleted) {
        res.status(404).json({
          success: false,
          message: 'Configuração não encontrada'
        });
        return;
      }

      res.status(200).json({
        success: true,
        message: 'Configuração deletada com sucesso'
      });
    } catch (error) {
      console.error('Erro no controller ConfigDebug (deleteConfig):', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      });
    }
  }

  async getGTMPreviewHeader(req: Request, res: Response): Promise<void> {
    try {
      const previewHeader = await this.configDebugService.getGTMPreviewHeader();

      if (!previewHeader) {
        res.status(404).json({
          success: false,
          message: 'Header de preview não configurado'
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: {
          _id: 'header_havan_debug',
          value: previewHeader,
          truncated: previewHeader.substring(0, 50) + '...'
        }
      });
    } catch (error) {
      console.error('Erro no controller ConfigDebug (getGTMPreviewHeader):', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      });
    }
  }
}
