import { DocumentModel, IDocument } from '../models/document.model';
import { MemoryCacheService } from './memory-cache.service';

export class GetDocumentService {
  private cache: MemoryCacheService;

  constructor() {
    this.cache = new MemoryCacheService();
  }

  async getDocument(documentId: string): Promise<IDocument | null> {
    try {
      // 1. Tentar buscar no cache primeiro
      const cacheKey = MemoryCacheService.generateDocumentKey(documentId);
      const cachedDocument = this.cache.get<IDocument>(cacheKey);
      
      if (cachedDocument) {
        console.log(`💾 Cache hit para documento: ${documentId}`);
        return cachedDocument;
      }

      // 2. Se não está no cache, buscar no MongoDB
      console.log(`🔍 Cache miss - buscando no MongoDB: ${documentId}`);
      const document = await DocumentModel.findOne({ documentId }).lean(); // .lean() para performance
      
      // 3. Se encontrou, salvar no cache
      if (document) {
        this.cache.set(cacheKey, document);
        console.log(`📝 Documento salvo no cache: ${documentId}`);
      }
      
      return document;
    } catch (error) {
      console.error(`❌ Erro ao buscar documento ${documentId}:`, error);
      throw new Error('Falha ao buscar documento no banco de dados');
    }
  }

  /**
   * Invalidar cache de um documento específico
   */
  invalidateCache(documentId: string): void {
    const cacheKey = MemoryCacheService.generateDocumentKey(documentId);
    this.cache.delete(cacheKey);
    console.log(`🗑️ Cache invalidado para documento: ${documentId}`);
  }

  /**
   * Estatísticas do cache para monitoramento
   */
  getCacheStats() {
    return this.cache.getStats();
  }
}