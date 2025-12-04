import { DocumentModel, IDocument } from '../models/document.model';
import { MemoryCacheService } from './memory-cache.service';

export class PatchDocumentService {
  private cache: MemoryCacheService;

  constructor() {
    this.cache = new MemoryCacheService();
  }

  async updateDocument(documentId: string, data: any): Promise<IDocument | null> {
    try {
      // 1. Invalidar cache antes da atualização
      const cacheKey = MemoryCacheService.generateDocumentKey(documentId);
      this.cache.delete(cacheKey);
      
      console.log(`🔄 Atualizando documento: ${documentId}`);
      
      const updatedDocument = await DocumentModel.findOneAndUpdate(
        { documentId },
        { 
          data,
          updatedAt: new Date()
        },
        { 
          new: true, // retorna o documento atualizado
          upsert: true // cria o documento se não existir
        }
      ).lean(); // .lean() para performance
      
      // 2. Salvar documento atualizado no cache
      if (updatedDocument) {
        this.cache.set(cacheKey, updatedDocument);
        console.log(`📝 Documento atualizado salvo no cache: ${documentId}`);
      }
      
      return updatedDocument;
    } catch (error) {
      console.error(`❌ Erro ao atualizar documento ${documentId}:`, error);
      throw new Error('Falha ao atualizar documento no banco de dados');
    }
  }

  /**
   * Estatísticas do cache para monitoramento
   */
  getCacheStats() {
    return this.cache.getStats();
  }
}