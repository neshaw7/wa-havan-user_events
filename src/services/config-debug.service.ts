import { ConfigDebugModel, IConfigDebug } from '../models/config-debug.model';

export class ConfigDebugService {
  async getConfigValue(configId: string): Promise<string | null> {
    try {
      console.log(`🔍 Buscando configuração debug: ${configId}`);
      
      const config = await ConfigDebugModel.findById(configId);
      
      if (!config) {
        console.warn(`⚠️  Configuração debug não encontrada: ${configId}`);
        return null;
      }

      console.log(`✅ Configuração debug encontrada: ${configId} = ${config.value}`);
      return config.value;
    } catch (error) {
      console.error(`❌ Erro ao buscar configuração debug ${configId}:`, error);
      return null;
    }
  }

  async getGTMPreviewHeader(): Promise<string | null> {
    return this.getConfigValue('header_havan_debug');
  }

  async getGTMServerUrl(): Promise<string | null> {
    try {
      console.log(`🔍 Buscando URL do GTM Server no documento: header_havan_debug`);
      
      const config = await ConfigDebugModel.findById('header_havan_debug');
      
      if (!config) {
        console.warn(`⚠️  Configuração debug não encontrada: header_havan_debug`);
        return null;
      }

      if (!config.url) {
        console.warn(`⚠️  Campo URL não encontrado no documento: header_havan_debug`);
        return null;
      }

      console.log(`✅ URL do GTM Server encontrada: ${config.url}`);
      return config.url;
    } catch (error) {
      console.error(`❌ Erro ao buscar URL do GTM Server:`, error);
      return null;
    }
  }

  async setConfigValue(configId: string, value: string, description?: string, url?: string): Promise<IConfigDebug | null> {
    try {
      console.log(`🔧 Atualizando configuração debug: ${configId} = ${value}`);
      
      const updateData: any = { 
        value,
        description,
        updatedAt: new Date()
      };

      if (url !== undefined) {
        updateData.url = url;
      }

      const config = await ConfigDebugModel.findByIdAndUpdate(
        configId,
        updateData,
        { 
          new: true,
          upsert: true
        }
      );
      
      console.log(`✅ Configuração debug atualizada: ${configId}`);
      return config;
    } catch (error) {
      console.error(`❌ Erro ao atualizar configuração debug ${configId}:`, error);
      return null;
    }
  }

  async deleteConfig(configId: string): Promise<boolean> {
    try {
      const result = await ConfigDebugModel.findByIdAndDelete(configId);
      
      if (!result) {
        console.warn(`⚠️  Configuração debug não encontrada para deletar: ${configId}`);
        return false;
      }

      console.log(`🗑️  Configuração debug deletada: ${configId}`);
      return true;
    } catch (error) {
      console.error(`❌ Erro ao deletar configuração debug ${configId}:`, error);
      return false;
    }
  }
}
