# WA Havan API - Documentação Completa

API REST para gerenciamento de documentos e processamento de webhooks com integração ao Google Tag Manager (GTM).

## 🚀 Tecnologias

- **Node.js LTS** + **TypeScript**
- **Express.js** para API REST  
- **MongoDB** com **Mongoose** para persistência
- **Axios** para requisições HTTP
- **Dotenv** para variáveis de ambiente
- **Docker** para containerização

## 📦 CI/CD

O projeto possui um pipeline automatizado no GitHub Actions que:

- Faz build automaticamente no push para `main` e `develop`
- Cria e publica a imagem Docker no GitHub Container Registry (GHCR)
- Tags automáticas baseadas na branch e commit SHA

### Como usar a imagem Docker:

```bash
# Fazer pull da imagem do GHCR
docker pull ghcr.io/SEU_USUARIO/wa-havan:latest

# Executar container
docker run -p 3000:3000 \
  -e NODE_ENV=production \
  -e MONGODB_URI=sua_string_conexao \
  ghcr.io/SEU_USUARIO/wa-havan:latest
```

## 🛠️ Desenvolvimento

### Scripts Disponíveis

- `npm run dev` - Inicia o servidor em modo de desenvolvimento com hot-reload
- `npm run dev:debug` - Inicia o servidor em modo debug (porta 9229)
- `npm run build` - Compila o TypeScript para JavaScript (com limpeza automática)
- `npm run build:watch` - Compila em modo watch
- `npm run build:clean` - Limpa e recompila tudo
- `npm run start` - Inicia o servidor compilado
- `npm run type-check` - Verifica tipos sem gerar arquivos
- `npm run type-check:watch` - Verifica tipos em modo watch
- `npm run clean` - Remove a pasta dist

### Configuração de Desenvolvimento

O projeto está configurado com:
- **TypeScript** otimizado para ES2022 com verificações rigorosas
- **Nodemon** para hot-reload durante desenvolvimento
- **Source Maps** para debugging
- **Path mapping** para imports mais limpos (@/* para src/*)
- **Incremental compilation** para builds mais rápidos
- **VS Code** configurado com debugging e formatação automática

## 📋 Visão Geral

Esta API fornece endpoints para:
- **Gerenciar documentos** em uma coleção MongoDB (CRUD completo)
- **Processar webhooks** normalizando dados e encaminhando para GTM Server
- **Health check** para monitoramento

### Configuração Base
- **URL Base**: `http://localhost:3000/api`
- **Formato de Dados**: JSON
- **Autenticação**: Não requerida (ambiente desenvolvimento)

## 📁 Estrutura do Projeto

```
src/
├── config/
│   └── database.ts          # Configuração do MongoDB
├── controller/
│   ├── get-document.controller.ts
│   ├── patch-document.controller.ts
│   └── webhook.controller.ts
├── models/
│   └── document.model.ts    # Schema do MongoDB
├── services/
│   ├── get-document.service.ts
│   ├── patch-document.service.ts
│   └── webhook.service.ts
└── main/
    ├── routes.ts           # Definição das rotas
    └── server.ts          # Servidor principal
```

## ⚙️ Configuração

### Variáveis de Ambiente (.env)

```env
# Servidor
PORT=3000
NODE_ENV=development

# MongoDB
MONGODB_URI=mongodb://localhost:27017/wa-havan
COLLECTION_NAME=documents

# Configuração Dinâmica
# NOTA: GTM_SERVE_URL agora é configurado dinamicamente via banco de dados
# Veja seção "Configuração Dinâmica" abaixo

# Autenticação (OBRIGATÓRIO para APIs protegidas)
API_TOKEN=seu-token-seguro-aqui

# Rate Limiting (opcional - otimizado para alto volume)
API_RATE_LIMIT_MAX=30000
WEBHOOK_RATE_LIMIT_MAX=10000
```

### Instalação

```bash
npm install
```

### Executar em desenvolvimento

```bash
npm run dev
```

### Build para produção

```bash
npm run build
npm start
```

---

## 🔧 Configuração e Instalação

### 1. Variáveis de Ambiente

Crie um arquivo `.env` na raiz do projeto:

```properties
# Configuração do Servidor
PORT=3000
NODE_ENV=production

# Banco de Dados
MONGODB_URI=mongodb://localhost:27017/wa-havan
COLLECTION_NAME=havan

# Segurança (OBRIGATÓRIO)
API_TOKEN=seu-token-super-seguro-aqui

# Rate Limiting (Alto Volume - E-commerce)
API_RATE_LIMIT_MAX=30000          # 30k req/15min
WEBHOOK_RATE_LIMIT_MAX=10000      # 10k webhooks/5min
```

**Descrição das variáveis**:
- `PORT`: Porta onde o servidor será executado
- `NODE_ENV`: Ambiente de execução (development/production)
- `MONGODB_URI`: String de conexão do MongoDB
- `COLLECTION_NAME`: Nome da coleção MongoDB onde os documentos serão armazenados
- `API_TOKEN`: Token de autenticação para APIs protegidas (OBRIGATÓRIO)
- `API_RATE_LIMIT_MAX`: Limite de requests para APIs (opcional)
- `WEBHOOK_RATE_LIMIT_MAX`: Limite de requests para webhooks (opcional)

### 2. Instalação

```bash
# Instalar dependências
npm install

# Desenvolvimento
npm run dev

# Build para produção
npm run build

# Executar em produção
npm start
```

### 3. Configuração Dinâmica (ConfigDebug)

O sistema utiliza **configuração dinâmica** via banco de dados, permitindo alterar configurações sem restart da aplicação.

#### Configurar URL do GTM Server e Headers

A URL do GTM Server e headers de preview são configurados dinamicamente através do documento `header_havan_debug`:

**Via API**:
```bash
# Criar/atualizar configuração completa
curl -X PUT "http://localhost:3000/api/config-debug/header_havan_debug" \
  -H "Authorization: Bearer SEU_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "value": "ZW52LTEyMnxwZ3B0UkJOTGx0WWNKRVNTUzVHRUpRfDE5OTExMjQ1ZDA3MzViYWJiMTlhNA==",
    "description": "Header x-gtm-server-preview para GTM Server",
    "url": "https://seu-gtm-server.com/datacollect"
  }'
```

**Via MongoDB diretamente**:
```javascript
// Conectar ao MongoDB e executar:
db.getCollection('config-debug').updateOne(
  { _id: "header_havan_debug" },
  { 
    $set: {
      value: "SEU_HEADER_DE_PREVIEW",
      url: "https://seu-gtm-server.com/datacollect",
      description: "Header x-gtm-server-preview para GTM Server",
      updatedAt: new Date()
    }
  },
  { upsert: true }
);
```

**Vantagens da Configuração Dinâmica**:
- ✅ **Sem restart**: Mudanças aplicadas imediatamente
- ✅ **Flexibilidade**: URLs diferentes por ambiente/teste
- ✅ **Auditoria**: Histórico de mudanças com timestamps
- ✅ **API management**: Alterar via API ou dashboard

---

## 📚 Endpoints Disponíveis

### 1. 🏥 Health Check

Verifica se o servidor está funcionando corretamente.

**Endpoint**: `GET /api/health`

**Resposta de Sucesso** (200):
```json
{
  "success": true,
  "message": "Servidor funcionando corretamente",
  "timestamp": "2025-09-01T20:00:00.000Z"
}
```

**Exemplo**:
```bash
curl -X GET "http://localhost:3000/api/health"
```

---

### 2. 🔍 Buscar Documento Específico

Busca um documento na coleção usando o `documentId`.

**Endpoint**: `GET /api/document?documentId={ID}`

**Parâmetros**:
- `documentId` (string, obrigatório): ID único do documento

**Resposta de Sucesso** (200):
```json
{
  "success": true,
  "data": {
    "_id": "60d5ecb74f8b2c001f5e4b8a",
    "documentId": "exemplo001",
    "data": {
      "nome": "João Silva",
      "email": "joao@exemplo.com",
      "idade": 30
    },
    "createdAt": "2025-09-01T19:30:00.000Z",
    "updatedAt": "2025-09-01T19:35:00.000Z",
    "__v": 0
  }
}
```

**Erros**:
- **404**: Documento não encontrado
- **400**: `documentId` não fornecido

**Exemplo**:
```bash
curl -X GET "http://localhost:3000/api/document?documentId=exemplo001"
```

---

### 3. 📋 Listar Todos os Documentos

Retorna todos os documentos da coleção ordenados por data de atualização.

**Endpoint**: `GET /api/documents`

**Resposta de Sucesso** (200):
```json
{
  "success": true,
  "data": [
    {
      "_id": "60d5ecb74f8b2c001f5e4b8a",
      "documentId": "exemplo001",
      "data": { "nome": "João Silva" },
      "createdAt": "2025-09-01T19:30:00.000Z",
      "updatedAt": "2025-09-01T19:35:00.000Z"
    }
  ],
  "count": 1
}
```

**Exemplo**:
```bash
curl -X GET "http://localhost:3000/api/documents"
```

---

### 4. 🔄 Criar/Atualizar Documento (UPSERT)

Cria um novo documento ou atualiza um existente usando o `documentId`.

**Endpoint**: `PATCH /api/document?documentId={ID}`

**Parâmetros**:
- `documentId` (string, obrigatório): ID único do documento

**Body** (JSON, obrigatório):
Qualquer estrutura JSON com os dados do documento.

**Comportamento**:
- **Documento não existe**: será criado
- **Documento existe**: será atualizado (merge dos dados)

**Resposta de Sucesso** (200):
```json
{
  "success": true,
  "message": "Documento atualizado com sucesso",
  "data": {
    "_id": "60d5ecb74f8b2c001f5e4b8a",
    "documentId": "exemplo001",
    "data": {
      "nome": "João Silva Updated",
      "telefone": "(11) 99999-9999"
    },
    "createdAt": "2025-09-01T19:30:00.000Z",
    "updatedAt": "2025-09-01T20:00:00.000Z"
  }
}
```

**Erros**:
- **400**: `documentId` não fornecido ou body vazio

**Exemplos**:

1. **Criar novo documento**:
```bash
curl -X PATCH "http://localhost:3000/api/document?documentId=cliente001" \
  -H "Content-Type: application/json" \
  -d '{
    "nome": "Ana Silva",
    "email": "ana@exemplo.com",
    "endereco": {
      "rua": "Rua das Palmeiras, 456",
      "cidade": "São Paulo",
      "cep": "01234-567"
    }
  }'
```

2. **Atualizar documento existente**:
```bash
curl -X PATCH "http://localhost:3000/api/document?documentId=cliente001" \
  -H "Content-Type: application/json" \
  -d '{
    "status": "ativo",
    "ultimoLogin": "2025-09-01T20:00:00.000Z"
  }'
```

---

### 5. 🗑️ Deletar Documento

Remove um documento da coleção usando o `documentId`.

**Endpoint**: `DELETE /api/document?documentId={ID}`

**Parâmetros**:
- `documentId` (string, obrigatório): ID único do documento

**Resposta de Sucesso** (200):
```json
{
  "success": true,
  "message": "Documento deletado com sucesso"
}
```

**Erros**:
- **404**: Documento não encontrado
- **400**: `documentId` não fornecido

**Exemplo**:
```bash
curl -X DELETE "http://localhost:3000/api/document?documentId=cliente001"
```

---

### 6. 🔗 Webhooks por Plataforma

Recebe webhooks de diferentes plataformas de e-commerce, aplicando normalização específica para cada uma.

#### 🌟 **NOVO**: Rota Dinâmica por Plataforma

**Endpoint**: `POST /api/webhook/:platform`

**Características**:
- ✅ **Público** (sem autenticação) - Perfeito para Shopify, VTEX, etc.
- ✅ **Normalização específica** por plataforma
- ✅ **Rate limiting** otimizado para alto volume
- ✅ **URL e headers dinâmicos** (sem restart)

#### Plataformas Suportadas

| Plataforma | Endpoint | Normalização |
|------------|----------|--------------|
| **Shopify** | `POST /api/webhook/shopify` | ✅ Campos específicos do Shopify |
| **VTEX** | `POST /api/webhook/vtex` | ✅ Estrutura VTEX (clientProfileData, etc.) |
| **Magento** | `POST /api/webhook/magento` | ✅ Campos do Magento (entity_id, etc.) |
| **WooCommerce** | `POST /api/webhook/woocommerce` | ✅ Estrutura WooCommerce |
| **Qualquer outra** | `POST /api/webhook/custom` | ✅ Normalização padrão |

#### Processamento Inteligente

1. **Identifica a plataforma** pelo parâmetro da URL
2. **Aplica normalização específica** baseada na plataforma
3. **Busca configurações dinâmicas** (URL + headers do GTM)
4. **Envia para GTM Server** com headers apropriados
5. **Retorna resultado** com informações da plataforma

#### Exemplos por Plataforma

**1. Shopify Webhook (Pedido Pago)**:
```bash
curl -X POST "http://localhost:3000/api/webhook/shopify" \
  -H "Content-Type: application/json" \
  -d '{
    "id": 1234567890,
    "name": "#1001",
    "email": "customer@example.com",
    "currency": "BRL",
    "total_price": "199.99",
    "financial_status": "paid",
    "customer": {
      "id": 987654321,
      "email": "customer@example.com",
      "first_name": "João",
      "last_name": "Silva",
      "phone": "+5511999999999"
    },
    "shipping_address": {
      "zip": "01310-100",
      "city": "São Paulo"
    },
    "line_items": [
      {
        "title": "Produto Teste",
        "quantity": 2,
        "price": "99.99"
      }
    ]
  }'
```

**2. VTEX Webhook (Pedido Criado)**:
```bash
curl -X POST "http://localhost:3000/api/webhook/vtex" \
  -H "Content-Type: application/json" \
  -d '{
    "orderId": "v12345678vtx",
    "sequence": "500001",
    "eventName": "order-created",
    "status": "ready-for-handling",
    "clientProfileData": {
      "userProfileId": "11111111-2222-3333-4444-555555555555",
      "email": "cliente@vtex.com",
      "firstName": "Maria",
      "lastName": "Santos",
      "document": "12345678901"
    },
    "shippingData": {
      "address": {
        "postalCode": "04567-890",
        "city": "São Paulo"
      }
    },
    "totals": [
      {"id": "Items", "name": "Total dos Itens", "value": 15990}
    ]
  }'
```

**3. WooCommerce Webhook**:
```bash
curl -X POST "http://localhost:3000/api/webhook/woocommerce" \
  -H "Content-Type: application/json" \
  -d '{
    "id": 12345,
    "status": "processing",
    "currency": "BRL",
    "total": "150.00",
    "customer_id": 987,
    "billing": {
      "email": "cliente@woo.com",
      "first_name": "Pedro",
      "last_name": "Costa",
      "postcode": "12345-678"
    }
  }'
```

#### Normalização Inteligente por Plataforma

**Shopify → GTM**:
- `financial_status: "paid"` → `event_name: "purchase"`
- `customer.id` → `client_id: "shopify_987654321"`
- `shipping_address.zip` → `cep: "01310"`

**VTEX → GTM**:
- `eventName: "order-created"` → `event_name: "order_created"`
- `clientProfileData.document` → `client_id: "vtex_12345678901"`
- `shippingData.address.postalCode` → `cep: "04567"`

**Resposta de Sucesso**:
```json
{
  "success": true,
  "message": "Webhook shopify processado e encaminhado com sucesso",
  "result": {
    "platform": "shopify",
    "processed": true,
    "gtmServerResponse": {"status": "ok"},
    "timestamp": "2025-09-04T13:12:08.197Z"
  }
}
```

### 7. ⚙️ APIs de Configuração Dinâmica

Gerencia configurações do sistema que são aplicadas em tempo real (sem restart).

#### 🔍 Buscar Configuração

**Endpoint**: `GET /api/config-debug/:configId`

**Autenticação**: `Bearer Token` (obrigatório)

**Exemplo**:
```bash
curl -X GET "http://localhost:3000/api/config-debug/header_havan_debug" \
  -H "Authorization: Bearer SEU_API_TOKEN"
```

**Resposta** (200):
```json
{
  "success": true,
  "data": {
    "_id": "header_havan_debug",
    "value": "ZW52LTEyMnxwZ3B0UkJO..."
  }
}
```

#### 🔧 Criar/Atualizar Configuração

**Endpoint**: `PUT /api/config-debug/:configId`

**Autenticação**: `Bearer Token` (obrigatório)

**Body**:
```json
{
  "value": "header-de-preview-base64",
  "description": "Header x-gtm-server-preview para GTM Server",
  "url": "https://novo-gtm-server.com/datacollect"
}
```

**Exemplo Completo**:
```bash
curl -X PUT "http://localhost:3000/api/config-debug/header_havan_debug" \
  -H "Authorization: Bearer SEU_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "value": "ZW52LTEyMnxwZ3B0UkJOTGx0WWNKRVNTUzVHRUpRfDE5OTExMjQ1ZDA3MzViYWJiMTlhNA==",
    "description": "Header x-gtm-server-preview para GTM Server do projeto Havan",
    "url": "https://waster-server.vgatecnologia.com.br/datacollect"
  }'
```

#### 🗑️ Deletar Configuração

**Endpoint**: `DELETE /api/config-debug/:configId`

**Autenticação**: `Bearer Token` (obrigatório)

**Exemplo**:
```bash
curl -X DELETE "http://localhost:3000/api/config-debug/header_havan_debug" \
  -H "Authorization: Bearer SEU_API_TOKEN"
```

#### 📋 Configurações Importantes

| ConfigId | Descrição | Campos |
|----------|-----------|--------|
| `header_havan_debug` | Header GTM + URL Server | `value` (header), `url` (GTM server) |

**⚠️ IMPORTANTE**: 
- Mudanças são aplicadas **imediatamente** nos próximos requests
- Campo `url` em `header_havan_debug` define onde webhooks são enviados
- Campo `value` em `header_havan_debug` define o header `x-gtm-server-preview`

---

## 📊 Códigos de Status HTTP

| Código | Significado | Casos de Uso |
|--------|-------------|--------------|
| **200** | Sucesso | Operação realizada com sucesso |
| **400** | Bad Request | Parâmetros inválidos ou ausentes |
| **404** | Not Found | Documento não encontrado |
| **500** | Internal Error | Erro interno do servidor |

---

## 🗂️ Estruturas de Dados

### Documento no MongoDB
```json
{
  "_id": "ObjectId gerado pelo MongoDB",
  "documentId": "ID único fornecido na query",
  "data": { /* Dados JSON do documento */ },
  "createdAt": "2025-09-01T19:30:00.000Z",
  "updatedAt": "2025-09-01T20:00:00.000Z",
  "__v": 0
}
```

### Webhook Normalizado (enviado para GTM)
```json
{
  "timestamp": "2025-09-01T20:00:00.000Z",
  "event_name": "purchase",
  "client_id": "wa_havan_1725220800000_abc123def",
  "user_properties": { /* propriedades do usuário */ },
  "custom_parameters": { /* parâmetros customizados */ },
  /* ...dados originais do webhook são mantidos */
}
```

---

## 🔍 Logs e Monitoramento

O servidor registra logs detalhados:

### Logs de Sistema
```
✅ Conectado ao MongoDB com sucesso!
🚀 Servidor WA Havan iniciado com sucesso!
📍 URL: http://localhost:3000
💾 MongoDB: mongodb://localhost:27017/wa-havan
📁 Collection: havan
🔗 GTM Server: https://sgpuymmh.soureicdn.com/datacollect
```

### Logs de Requisições
```
2025-09-01T20:00:00.000Z - GET /api/health
2025-09-01T20:00:15.000Z - PATCH /api/document
2025-09-01T20:00:30.000Z - POST /api/webhook
```

### Logs de Webhook
```
📥 Webhook recebido: { timestamp: "...", data: {...} }
✅ Webhook processado com sucesso: { timestamp: "...", gtmStatus: 200 }
❌ Erro no GTM Server: { status: 404, message: "..." }
```

---

## 🧪 Testes

### Script de Teste Automatizado

Execute o script de testes incluído:

```bash
chmod +x test-api.sh
./test-api.sh
```

### Testes Manuais

**1. Testar Health Check (Público)**:
```bash
curl http://localhost:3000/api/health
```

**2. Criar e buscar documento (Protegido)**:
```bash
# Criar documento
curl -X PATCH "http://localhost:3000/api/document?documentId=teste" \
  -H "Authorization: Bearer SEU_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"nome": "Teste", "valor": 123}'

# Buscar documento criado
curl -H "Authorization: Bearer SEU_API_TOKEN" \
  "http://localhost:3000/api/document?documentId=teste"
```

**3. Testar Webhooks por Plataforma (Público)**:
```bash
# Teste Shopify
curl -X POST "http://localhost:3000/api/webhook/shopify" \
  -H "Content-Type: application/json" \
  -d '{
    "id": 1234567890,
    "financial_status": "paid",
    "total_price": "199.99",
    "customer": {"id": 987654321, "email": "test@shopify.com"}
  }'

# Teste VTEX  
curl -X POST "http://localhost:3000/api/webhook/vtex" \
  -H "Content-Type: application/json" \
  -d '{
    "orderId": "vtx123456",
    "eventName": "order-created",
    "clientProfileData": {"email": "test@vtex.com"}
  }'

# Teste Personalizado
curl -X POST "http://localhost:3000/api/webhook/custom" \
  -H "Content-Type: application/json" \
  -d '{"event": "test", "data": "webhook_test"}'
```

**4. Configuração Dinâmica (Protegido)**:
```bash
# Configurar GTM Server e Headers
curl -X PUT "http://localhost:3000/api/config-debug/header_havan_debug" \
  -H "Authorization: Bearer SEU_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "value": "seu-header-base64",
    "url": "https://seu-gtm-server.com/datacollect",
    "description": "Configuração GTM para testes"
  }'

# Buscar configuração
curl -H "Authorization: Bearer SEU_API_TOKEN" \
  "http://localhost:3000/api/config-debug/header_havan_debug"
```

**5. Teste Completo de Workflow**:
```bash
# 1. Configure o GTM Server
curl -X PUT "http://localhost:3000/api/config-debug/header_havan_debug" \
  -H "Authorization: Bearer SEU_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"value": "header123", "url": "https://gtm.example.com/collect"}'

# 2. Envie webhook Shopify (será enviado para URL configurada acima)
curl -X POST "http://localhost:3000/api/webhook/shopify" \
  -H "Content-Type: application/json" \
  -d '{"id": 123, "financial_status": "paid"}'

# 3. Verifique logs do servidor para confirmar envio
```

---

## 🏗️ Arquitetura do Projeto

```
src/
├── config/
│   └── database.ts          # Configuração MongoDB
├── models/
│   └── document.model.ts    # Schema Mongoose
├── services/
│   ├── get-document.service.ts     # Lógica de busca
│   ├── patch-document.service.ts   # Lógica de CRUD
│   └── webhook.service.ts          # Processamento webhook
├── controller/
│   ├── get-document.controller.ts     # Controller de busca
│   ├── patch-document.controller.ts   # Controller de CRUD
│   └── webhook.controller.ts          # Controller de webhook
└── main/
    ├── routes.ts            # Definição das rotas
    └── server.ts            # Configuração do servidor
```

### Padrão de Arquitetura

**Controller → Service → Model**

- **Controllers**: Gerenciam requisições/respostas HTTP
- **Services**: Contêm a lógica de negócio
- **Models**: Definem a estrutura dos dados (Mongoose)
- **Config**: Configurações de infraestrutura (DB, etc.)

---

## 🚨 Tratamento de Erros

### Erros Globais
O servidor possui middleware global para capturar erros não tratados:

```javascript
app.use((err, req, res, next) => {
  console.error('Erro não tratado:', err);
  res.status(500).json({
    success: false,
    message: 'Erro interno do servidor'
  });
});
```

### Erros de Webhook
Webhooks que falham são registrados, mas retornam HTTP 200 para evitar retentativas:

```json
{
  "success": false,
  "message": "Erro ao processar webhook, mas foi recebido",
  "error": "Detalhes do erro",
  "timestamp": "2025-09-01T20:00:00.000Z"
}
```

---

## 🔒 Considerações de Segurança

### Arquitetura de Segurança

#### 🔓 Rotas Públicas (Sem Autenticação)
- `GET /api/health` - Health check para K8s
- `POST /api/webhook/:platform` - Webhooks externos (Shopify, VTEX, etc.)

#### 🔐 Rotas Protegidas (Requer Bearer Token)
- `GET /api/document` - Buscar documentos
- `PATCH /api/document` - Criar/atualizar documentos  
- `DELETE /api/document` - Deletar documentos
- `GET /api/config-debug/:configId` - Buscar configurações
- `PUT /api/config-debug/:configId` - Atualizar configurações
- `DELETE /api/config-debug/:configId` - Deletar configurações
- `GET /api/status` - Status detalhado do sistema

### Implementado em Produção
- ✅ **Autenticação via Bearer Token** (`API_TOKEN` obrigatório)
- ✅ **Rate Limiting** otimizado para alto volume e-commerce:
  - Health checks: 60 req/min
  - APIs: 30,000 req/15min (~2,000 req/min)
  - Webhooks: 10,000 req/5min (~2,000 req/min)
- ✅ **Helmet** para headers de segurança
- ✅ **CORS** configurado com origins específicos
- ✅ **Request logging** completo
- ✅ **Parsing limitado** de JSON (10MB)
- ✅ **Proxy trust** para load balancers

### Recomendações Adicionais
- 🔍 **Webhook signatures** (validar origem dos webhooks)
- 📝 **Logs estruturados** (JSON) para produção
- 🌐 **HTTPS obrigatório** 
- 📊 **Monitoramento e alertas** (APM)
- 🚫 **Não commitar** secrets no código

---

## ⚡ Performance

### Otimizações Implementadas
- **Índices MongoDB**: `documentId` é indexado e único
- **Ordenação**: Documentos ordenados por `updatedAt` (descendente)
- **Timeout**: Requisições para GTM com timeout de 10s
- **Conexão DB**: Singleton pattern para conexão MongoDB

### Métricas Esperadas
- **Busca por documentId**: ~1-5ms
- **Inserção/atualização**: ~5-15ms  
- **Webhook processing**: ~100-500ms (depende do GTM)

---

## 🤝 Contribuição

### Estrutura de Commits
```
feat: adicionar novo endpoint
fix: corrigir erro na validação
docs: atualizar documentação
refactor: melhorar estrutura do código
```

### Desenvolvimento Local
1. Clone o repositório
2. Instale dependências: `npm install`
3. Configure `.env`
4. Execute: `npm run dev`
5. Teste: `./test-api.sh`

---

**🎯 API pronta para uso em desenvolvimento!**  
**📞 Para produção, considere as recomendações de segurança.**
