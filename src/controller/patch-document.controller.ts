import { Request, Response } from 'express';
import { PatchDocumentService } from '../services/patch-document.service';

export class PatchDocumentController {
  private patchDocumentService: PatchDocumentService;

  constructor() {
    this.patchDocumentService = new PatchDocumentService();
  }

  async updateDocument(req: Request, res: Response): Promise<void> {
    try {
      const { documentId } = req.query;
      const data = req.body;

      if (!documentId || typeof documentId !== 'string') {
        res.status(400).json({
          success: false,
          message: 'documentId é obrigatório na query string'
        });
        return;
      }

      if (!data || Object.keys(data).length === 0) {
        res.status(400).json({
          success: false,
          message: 'Dados são obrigatórios no body da requisição'
        });
        return;
      }
      
      const updatedDocument = await this.patchDocumentService.updateDocument(documentId, data);

      res.status(200).json({
        success: true,
        message: 'Documento atualizado com sucesso',
        data: updatedDocument
      });
    } catch (error) {
      console.error('Erro no controller PatchDocument:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      });
    }
  }
}