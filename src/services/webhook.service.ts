import dotenv from 'dotenv';
import { ConfigDebugService } from './config-debug.service';
import { GetDocumentService } from './get-document.service';

dotenv.config();

export class WebhookService {
  private configDebugService: ConfigDebugService;
  private getDocumentService: GetDocumentService;

  constructor() {
    this.configDebugService = new ConfigDebugService();
    this.getDocumentService = new GetDocumentService();
  }

  async processWebhook(webhookData: any): Promise<any> {
    try {
      let enrichedData = webhookData;

      // Se o webhook tem cart_token dentro de data, buscar documento no cache/MongoDB
      if (webhookData.data?.cart_token) {
        console.log(`🛒 Cart token detectado: ${webhookData.data.cart_token}`);

        const cartDocument = await this.getDocumentService.getDocument(
          webhookData.data.cart_token
        );

        if (cartDocument) {
          console.log(
            `📦 Documento encontrado para cart_token: ${webhookData.data.cart_token}`
          );

          // Criar "webhookao" - estrutura { webhook: {}, database: {} }
          enrichedData = {
            webhook: webhookData,
            database: {
              document_id: cartDocument.documentId,
              data: cartDocument.data,
              created_at: cartDocument.createdAt,
              updated_at: cartDocument.updatedAt,
            },
            cart_token: webhookData.data.cart_token,
            is_webhookao: true,
          };
        } else {
          console.warn(
            `⚠️ Documento não encontrado para cart_token: ${webhookData.data.cart_token}`
          );
          // Manter estrutura padrão mas indicar que não encontrou dados
          enrichedData = {
            webhook: webhookData,
            database: null,
            cart_token: webhookData.data.cart_token,
            is_webhookao: false,
            cart_data_found: false,
          };
        }
      }

      // Normalizar os dados do webhook (agora enriquecido)
      const normalizedData = this.normalizeWebhookData(enrichedData);

      // Enviar para o GTM Server
      const response = await this.sendToGTMServer(normalizedData);

      return {
        success: true,
        originalData: webhookData,
        enrichedData: enrichedData,
        normalizedData,
        gtmResponse: response.data,
        statusCode: response.status,
      };
    } catch (error) {
      console.error('Erro ao processar webhook:', error);
      throw error;
    }
  }

  async processWebhookByPlatform(
    platform: string,
    webhookData: any
  ): Promise<any> {
    let enrichedData = webhookData;

    if (enrichedData?.cart_token) {
      const cartDocument = await this.getDocumentService.getDocument(
        webhookData.cart_token
      );

      if (cartDocument) {
        console.log(`[MAGENTO] Documento encontrado para cart_token:`);

        enrichedData = {
          webhook: webhookData,
          database: cartDocument.data,
        };

        console.log(`[MAGENTO] Webhookao criado com sucesso!`);
      } else {
        enrichedData = {
          webhook: webhookData,
          database: null,
          is_webhookao: false,
          platform: 'magento',
          cart_data_found: false,
        };
      }
    }

    const normalizedData = this.normalizeWebhookDataByPlatform(
      platform,
      enrichedData
    );

    const response = await this.sendToGTMServer(normalizedData);

    return {
      success: true,
      platform,
      originalData: webhookData,
      enrichedData: enrichedData !== webhookData ? enrichedData : undefined,
      normalizedData,
      statusCode: response.status,
    };
  }

  private normalizeWebhookData(data: any): any {
    // Implementar normalização dos dados conforme necessário
    // Por exemplo, garantir que certas propriedades existam
    const normalized = {
      timestamp: new Date().toISOString(),
      event_name: data.event_name || 'webhook_received',
      client_id: data.client_id || this.generateClientId(),
      guigao: data.guigao || 'default',
      user_properties: data.user_properties || {},
      custom_parameters: data.custom_parameters || {},
      ...data,
      cep: data.cep?.slice(0, 5),
    };

    return normalized;
  }

  private normalizeWebhookDataByPlatform(platform: string, data: any): any {
    const timestamp = new Date().toISOString();

    console.log(
      `🔧 Normalizando dados para plataforma: ${platform.toUpperCase()}`
    );

    switch (platform.toLowerCase()) {
      case 'shopify':
        return this.normalizeShopifyWebhook(data, timestamp);

      case 'vtex':
        return this.normalizeVtexWebhook(data, timestamp);

      case 'magento':
        return this.normalizeMagentoWebhook(data, timestamp);

      case 'woocommerce':
        return this.normalizeWooCommerceWebhook(data, timestamp);

      default:
        console.warn(
          `⚠️ Plataforma ${platform} não reconhecida, usando normalização padrão`
        );
        return this.normalizeWebhookData(data);
    }
  }

  private normalizeShopifyWebhook(data: any, timestamp: string): any {
    // Normalização específica para Shopify - estrutura real
    const normalized = {
      timestamp,
      event_name: this.mapShopifyEventName(data),
      platform: 'shopify',
      user_properties: {
        customer_id: data.customer?.id?.toString(),
        email: data.customer?.email || data.contact_email || data.email,
        first_name: data.customer?.first_name,
        last_name: data.customer?.last_name,
        phone: data.customer?.phone || data.billing_address?.phone,
        accepts_marketing: data.buyer_accepts_marketing,
        customer_locale: data.customer_locale,
      },
      custom_parameters: {
        order_id: data.id?.toString(),
        order_number: data.number || data.order_number,
        order_name: data.name,
        total_price: parseFloat(
          data.total_price || data.current_total_price || 0
        ),
        subtotal_price: parseFloat(
          data.subtotal_price || data.current_subtotal_price || 0
        ),
        total_discounts: parseFloat(
          data.total_discounts || data.current_total_discounts || 0
        ),
        total_tax: parseFloat(data.total_tax || data.current_total_tax || 0),
        currency: data.currency || data.presentment_currency,
        financial_status: data.financial_status,
        fulfillment_status: data.fulfillment_status,
        cancelled_at: data.cancelled_at,
        cancel_reason: data.cancel_reason,
        test: data.test,
        line_items_count: data.line_items?.length || 0,
        gateway: data.payment_gateway_names?.[0] || 'unknown',
        source_name: data.source_name,
        processed_at: data.processed_at,
        created_at: data.created_at,
        updated_at: data.updated_at,
      },
      guigao: data.guigao || 'shopify_havan',
      cep: this.extractCepFromShopifyOrder(data),
      // Manter dados originais para debug, mas limpar alguns campos grandes
      original_data: {
        ...data,
        line_items: data.line_items?.map((item: any) => ({
          id: item.id,
          name: item.name,
          price: item.price,
          quantity: item.quantity,
          sku: item.sku,
          variant_id: item.variant_id,
        })),
      },
    };

    // Limpar campos undefined/null para não enviar lixo para o GTM
    return this.cleanupNormalizedData(normalized);
  }

  private normalizeVtexWebhook(data: any, timestamp: string): any {
    // Normalização específica para VTEX
    return {
      timestamp,
      event_name: data.eventName || 'vtex_webhook_received',
      client_id: data.clientProfileData?.document
        ? `vtex_${data.clientProfileData.document}`
        : this.generateClientId(),
      platform: 'vtex',
      user_properties: {
        customer_id: data.clientProfileData?.userProfileId,
        email: data.clientProfileData?.email,
        first_name: data.clientProfileData?.firstName,
        last_name: data.clientProfileData?.lastName,
        phone: data.clientProfileData?.phone,
        document: data.clientProfileData?.document,
      },
      custom_parameters: {
        order_id: data.orderId,
        sequence: data.sequence,
        total_value: data.totals?.reduce(
          (sum: number, total: any) => sum + total.value,
          0
        ),
        status: data.status,
        items_count: data.items?.length || 0,
      },
      guigao: data.guigao || 'vtex_default',
      cep: data.shippingData?.address?.postalCode?.slice(0, 5),
      ...data,
    };
  }

  private normalizeMagentoWebhook(data: any, timestamp: string): any {
    const webhookData = data.webhook || data;
    const databaseData = data.database;

    // Dados base do webhook Magento
    const baseNormalization = {
      timestamp,
      event_name: 'Evento Magento',
    };

    // Preservar estrutura webhookao completa
    const result = {
      ...baseNormalization,
      webhook: webhookData,
      database: databaseData,
    };

    // Limpar campos undefined/null
    return this.cleanupNormalizedData(result);
  }

  private normalizeWooCommerceWebhook(data: any, timestamp: string): any {
    // Normalização específica para WooCommerce
    return {
      timestamp,
      event_name: data.event || 'woocommerce_webhook_received',
      client_id: data.customer_id
        ? `woo_${data.customer_id}`
        : this.generateClientId(),
      platform: 'woocommerce',
      user_properties: {
        customer_id: data.customer_id,
        email: data.billing?.email,
        first_name: data.billing?.first_name,
        last_name: data.billing?.last_name,
        phone: data.billing?.phone,
      },
      custom_parameters: {
        order_id: data.id,
        order_key: data.order_key,
        total: parseFloat(data.total || 0),
        status: data.status,
        currency: data.currency,
        payment_method: data.payment_method,
      },
      guigao: data.guigao || 'woocommerce_default',
      cep:
        data.shipping?.postcode?.slice(0, 5) ||
        data.billing?.postcode?.slice(0, 5),
      ...data,
    };
  }

  private mapShopifyEventName(data: any): string {
    // Mapear eventos do Shopify para nomes padronizados baseado no estado real
    if (data.cancelled_at && data.cancel_reason) {
      return 'order_cancelled';
    }

    if (data.financial_status === 'paid') {
      return 'purchase';
    }

    if (data.financial_status === 'voided') {
      return 'order_voided';
    }

    if (data.financial_status === 'refunded') {
      return 'order_refunded';
    }

    if (data.fulfillment_status === 'fulfilled') {
      return 'order_fulfilled';
    }

    if (data.fulfillment_status === 'partial') {
      return 'order_partially_fulfilled';
    }

    if (data.id && data.financial_status === 'pending') {
      return 'order_pending';
    }

    if (data.id && !data.financial_status) {
      return 'order_created';
    }

    return 'shopify_order_updated';
  }

  private extractCepFromShopifyOrder(data: any): string | undefined {
    // Priorizar endereço de entrega, depois cobrança
    const shippingZip = data.shipping_address?.zip;
    const billingZip = data.billing_address?.zip;

    const zip = shippingZip || billingZip;
    if (!zip) return undefined;

    // CEP brasileiro tem 8 dígitos (pode ter hífen), pegar só os primeiros 5
    const cleanZip = zip.replace(/\D/g, '');
    if (cleanZip.length >= 5) {
      return cleanZip.slice(0, 5);
    }

    return undefined;
  }

  private cleanupNormalizedData(data: any): any {
    // Remover campos undefined, null e strings vazias para não poluir o GTM
    const cleaned: any = {};

    for (const [key, value] of Object.entries(data)) {
      if (value !== undefined && value !== null && value !== '') {
        if (typeof value === 'object' && value !== null) {
          const cleanedObj = this.cleanupNormalizedData(value);
          if (Object.keys(cleanedObj).length > 0) {
            cleaned[key] = cleanedObj;
          }
        } else {
          cleaned[key] = value;
        }
      }
    }

    return cleaned;
  }

  private async sendToGTMServer(data: any): Promise<any> {
    try {
      const gtmServerUrl = await this.configDebugService.getGTMServerUrl();

      if (!gtmServerUrl) {
        throw new Error(
          'URL do GTM Server não está configurada no documento header_havan_debug (campo: url)'
        );
      }

      console.log(`🔗 Enviando para GTM Server: ${gtmServerUrl}`);

      if (gtmServerUrl.includes('0.0.0.0')) {
        throw new Error(`URL inválida do GTM Server: ${gtmServerUrl}`);
      }

      const previewHeader = await this.configDebugService.getGTMPreviewHeader();

      const headers: any = {
        'Content-Type': 'application/json',
      };

      if (previewHeader) {
        headers['x-gtm-server-preview'] = previewHeader;
        console.log(
          `🔧 Usando header de preview dinâmico: ${previewHeader.substring(
            0,
            20
          )}...`
        );
      }

      console.log(`Requisição:`, headers, gtmServerUrl);

      const response = await fetch(`${gtmServerUrl}`, {
        method: 'POST',
        headers,
        body: JSON.stringify(data),
      });

      // Verificar se a resposta foi bem-sucedida
      if (!response.ok) {
        console.error(`🔴 GTM Server retornou erro ${response.status}:`, {
          status: response.status,
          statusText: response.statusText,
          url: gtmServerUrl,
        });

        throw new Error(`Request failed with status code ${response.status}`);
      }

      return {
        status: response.status,
        statusText: response.statusText,
        headers: response.headers,
      };
    } catch (error) {
      // Tratar erros específicos do fetch
      if (error instanceof TypeError && error.message.includes('fetch')) {
        console.error(
          '🔴 Erro de rede - Verifique se o GTM Server está acessível'
        );
        throw new Error(`Erro ao conectar com o GTM Server: ${error.message}`);
      }

      if (error instanceof Error) {
        if (error.message.includes('Bad Gateway')) {
          throw new Error(
            `Erro ao conectar com a API externa: ${error.message}`
          );
        }
      }

      throw error;
    }
  }

  private generateClientId(): string {
    return `wa_havan_${Date.now()}_${Math.random()
      .toString(36)
      .substring(2, 11)}`;
  }

  /**
   * Mapear eventos do Magento baseado no estado da order
   */
  private mapMagentoEventName(
    data: any,
    webhookData?: any,
    databaseData?: any
  ): string {
    // Priorizar dados do webhook para determinar evento
    const webhook = webhookData || data;

    // Se é webhookao com dados do banco, usar evento específico
    if (data.is_webhookao && databaseData) {
      return 'magento_webhookao_received';
    }

    // Mapear baseado no status de pagamento (comum no Magento)
    const paymentStatus = webhook.data?.['payment[status]'];
    const paymentMethod = webhook.data?.['payment[method]'];

    if (paymentMethod === 'PIX' && paymentStatus === '') {
      return 'order_pending_payment';
    }

    if (paymentStatus === 'paid' || paymentStatus === 'complete') {
      return 'purchase';
    }

    if (paymentStatus === 'canceled' || paymentStatus === 'cancelled') {
      return 'order_cancelled';
    }

    if (paymentStatus === 'refunded') {
      return 'order_refunded';
    }

    // Fallback para evento padrão
    if (webhook.data?.id) {
      return 'order_created';
    }

    return data.event_name || webhook.event_name || 'magento_webhook_received';
  }

  /**
   * Extrair e formatar itens do carrinho Magento para GTM
   */
  private extractMagentoCartItems(items: any[]): any[] {
    if (!items || !Array.isArray(items)) {
      return [];
    }

    return items.slice(0, 20).map(item => ({
      // Limitar a 20 itens para não sobrecarregar
      item_id: item.item_id,
      product_id: item.product_id,
      sku: item.sku,
      name: item.name,
      price: parseFloat(item.price || 0),
      qty: parseFloat(item.qty || 0),
      product_type: item.product_type,
      quote_id: item.quote_id,
    }));
  }
}
