import dotenv from 'dotenv';
import mongoose from 'mongoose';

dotenv.config();

export class DatabaseConfig {
  private static instance: DatabaseConfig;

  private constructor() {}

  public static getInstance(): DatabaseConfig {
    if (!DatabaseConfig.instance) {
      DatabaseConfig.instance = new DatabaseConfig();
    }
    return DatabaseConfig.instance;
  }

  public async connect(): Promise<void> {
    try {
      const mongoUri = process.env.MONGODB_URI;
      if (!mongoUri) {
        throw new Error('MONGODB_URI não está definida no arquivo .env');
      }

      console.log('🔄 Conectando ao MongoDB...');

      await mongoose.connect(mongoUri, {
        serverSelectionTimeoutMS: 5000, // Timeout de 5 segundos
        socketTimeoutMS: 45000,
      });

      console.log('✅ Conectado ao MongoDB com sucesso!');
    } catch (error) {
      console.error('❌ Erro ao conectar com o MongoDB:', error);

      // Em desenvolvimento, continuar sem MongoDB
      if (process.env.NODE_ENV === 'development') {
        console.warn('⚠️  Continuando sem MongoDB em modo desenvolvimento...');
        return;
      }

      process.exit(1);
    }
  }

  public async disconnect(): Promise<void> {
    try {
      await mongoose.disconnect();
      console.log('✅ Desconectado do MongoDB');
    } catch (error) {
      console.error('❌ Erro ao desconectar do MongoDB:', error);
    }
  }
}
