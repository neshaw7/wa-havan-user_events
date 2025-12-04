/**
 * Memory Cache Service - HAVAN
 * Cache em memória para reduzir carga no MongoDB
 * Ideal para quando não há Redis disponível
 */

interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number;
}

export class MemoryCacheService {
  private cache = new Map<string, CacheEntry<any>>();
  private maxSize: number;
  private enabled: boolean;
  private memoryLimitMB: number;
  private cleanupInterval: NodeJS.Timeout | null = null;

  constructor() {
    this.maxSize = parseInt(process.env.CACHE_MAX_SIZE || '5000');
    this.memoryLimitMB = parseInt(process.env.CACHE_MEMORY_LIMIT_MB || '512');
    this.enabled = process.env.ENABLE_MEMORY_CACHE === 'true';
    
    if (this.enabled) {
      const cleanupIntervalMs = parseInt(process.env.CACHE_CLEANUP_INTERVAL_MS || '120000');
      
      // Limpar cache expirado mais frequentemente
      this.cleanupInterval = setInterval(() => {
        this.cleanExpired();
        this.checkMemoryUsage();
      }, cleanupIntervalMs);
      
      console.log(`🧠 Memory Cache habilitado:`);
      console.log(`   - Máximo items: ${this.maxSize}`);
      console.log(`   - Limite RAM: ${this.memoryLimitMB}MB`);
      console.log(`   - Limpeza: ${cleanupIntervalMs/1000}s`);
    }
  }

  /**
   * Buscar item do cache
   */
  get<T>(key: string): T | null {
    if (!this.enabled) return null;

    const entry = this.cache.get(key);
    if (!entry) {
      this.misses++;
      return null;
    }

    // Verificar se expirou
    if (Date.now() > entry.timestamp + entry.ttl) {
      this.cache.delete(key);
      this.misses++;
      return null;
    }

    this.hits++;
    return entry.data as T;
  }

  /**
   * Salvar item no cache
   */
  set<T>(key: string, data: T, ttlSeconds?: number): void {
    if (!this.enabled) return;

    const ttl = (ttlSeconds || parseInt(process.env.CACHE_TTL || '300')) * 1000;
    
    // Se cache está cheio, remover item mais antigo
    if (this.cache.size >= this.maxSize) {
      this.evictOldest();
    }

    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl
    });
  }

  /**
   * Remover item do cache
   */
  delete(key: string): void {
    if (!this.enabled) return;
    this.cache.delete(key);
  }

  /**
   * Limpar cache expirado
   */
  private cleanExpired(): void {
    if (!this.enabled) return;

    const now = Date.now();
    let cleaned = 0;

    for (const [key, entry] of this.cache.entries()) {
      if (now > entry.timestamp + entry.ttl) {
        this.cache.delete(key);
        cleaned++;
      }
    }

    if (cleaned > 0) {
      console.log(`🧹 Cache limpo: ${cleaned} items expirados removidos`);
    }
  }

  /**
   * Remover item mais antigo (LRU simples)
   */
  private evictOldest(): void {
    const firstKey = this.cache.keys().next().value;
    if (firstKey) {
      this.cache.delete(firstKey);
    }
  }

  /**
   * Verificar uso de memória e limpar se necessário
   */
  private checkMemoryUsage(): void {
    if (!this.enabled) return;

    const memUsage = process.memoryUsage();
    const heapUsedMB = memUsage.heapUsed / 1024 / 1024;
    const rssUsedMB = memUsage.rss / 1024 / 1024;
    
    // Se heap usado > 70% do limite K8s (1.4GB de 2GB), limpar cache agressivamente
    const heapLimitMB = 1400; // 70% de 2GB K8s limit
    
    if (heapUsedMB > heapLimitMB) {
      console.warn(`🚨 Memória alta: ${heapUsedMB.toFixed(0)}MB - Limpando cache agressivamente`);
      this.aggressiveCleanup();
    }
    
    // Log a cada 5 minutos para monitoramento
    const now = Date.now();
    if (!this.lastMemoryLog || now - this.lastMemoryLog > 5 * 60 * 1000) {
      console.log(`📊 Uso memória: Heap ${heapUsedMB.toFixed(0)}MB, RSS ${rssUsedMB.toFixed(0)}MB, Cache ${this.cache.size} items`);
      this.lastMemoryLog = now;
    }
  }

  private lastMemoryLog: number = 0;

  /**
   * Limpeza agressiva quando memória alta
   */
  private aggressiveCleanup(): void {
    const targetSize = Math.floor(this.maxSize * 0.3); // Manter só 30%
    const itemsToRemove = this.cache.size - targetSize;
    
    if (itemsToRemove > 0) {
      // Remover itens mais antigos
      const entries = Array.from(this.cache.entries());
      entries
        .sort((a, b) => a[1].timestamp - b[1].timestamp) // Mais antigos primeiro
        .slice(0, itemsToRemove)
        .forEach(([key]) => this.cache.delete(key));
      
      console.warn(`🧹 Limpeza agressiva: removidos ${itemsToRemove} items do cache`);
    }
    
    // Forçar garbage collection se disponível
    if (global.gc) {
      global.gc();
      console.log(`🗑️  Garbage collection executado`);
    }
  }

  /**
   * Estatísticas do cache com monitoramento de memória
   */
  getStats() {
    const memUsage = process.memoryUsage();
    return {
      enabled: this.enabled,
      size: this.cache.size,
      maxSize: this.maxSize,
      memoryLimitMB: this.memoryLimitMB,
      memory: {
        heapUsedMB: Math.round(memUsage.heapUsed / 1024 / 1024),
        heapTotalMB: Math.round(memUsage.heapTotal / 1024 / 1024),
        rssMB: Math.round(memUsage.rss / 1024 / 1024),
        externalMB: Math.round(memUsage.external / 1024 / 1024)
      },
      hitRate: this.calculateHitRate()
    };
  }

  private hits = 0;
  private misses = 0;

  private calculateHitRate(): string {
    const total = this.hits + this.misses;
    if (total === 0) return '0%';
    return `${((this.hits / total) * 100).toFixed(1)}%`;
  }

  /**
   * Limpar todo o cache
   */
  clear(): void {
    this.cache.clear();
    this.hits = 0;
    this.misses = 0;
    console.log('🧠 Cache limpo completamente');
  }

  /**
   * Destruir cache e limpar interval (para shutdown graceful)
   */
  destroy(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
    this.clear();
    console.log('🧠 Memory Cache destruído');
  }

  /**
   * Gerar chave de cache para documento
   */
  static generateDocumentKey(documentId: string): string {
    return `${process.env.CACHE_PREFIX || 'havan:docs'}:${documentId}`;
  }
}