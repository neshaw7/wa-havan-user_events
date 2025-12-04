import { Request, Response } from 'express';
import { GetDocumentService } from '../services/get-document.service';

export class GetDocumentController {
  private getDocumentService: GetDocumentService;

  constructor() {
    this.getDocumentService = new GetDocumentService();
  }

  async getDocument(req: Request, res: Response): Promise<void> {
    try {
      const { documentId } = req.query;

      if (!documentId || typeof documentId !== 'string') {
        res.status(400).json({
          success: false,
          message: 'documentId é obrigatório na query string'
        });
        return;
      }

      const document = await this.getDocumentService.getDocument(documentId);

      if (!document) {
        res.status(404).json({
          success: false,
          message: 'Documento não encontrado'
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: document
      });
    } catch (error) {
      console.error('Erro no controller GetDocument:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      });
    }
  }
}