# Google Sheets Integration Guide

## Visão Geral

Esta API agora possui integração com Google Sheets através do Google Apps Script. Você pode enviar dados em formato JSON via HTTP POST e eles serão automaticamente enviados para sua planilha do Google Sheets.

## Configuração

### 1. Configure a variável de ambiente

No arquivo `.env`, adicione a URL do seu Google Apps Script:

```env
GOOGLE_SHEETS_URL=https://script.google.com/macros/s/AKfycbzsDqxQJ2lrhHay0U--5kFlI9iWP4BTPi09oH2aIZxunYfNdksSBwpGIjGP7CyMAnWG/exec
```

### 2. Configure o Google Apps Script

Crie um script no Google Apps Script que receberá os dados via **POST com parâmetros na URL**. Exemplo:

```javascript
function doPost(e) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();

  // Extrair parâmetros da query string (vêm na URL mesmo sendo POST)
  const params = e.parameter;

  // Criar linha com os dados recebidos
  const row = [
    new Date(),
    params.user_id || '',
    params.event_name || '',
    params.item_id || '',
    params.quantity || '',
    // Adicione mais campos conforme necessário
  ];

  // Adicionar linha à planilha
  sheet.appendRow(row);

  return ContentService.createTextOutput(JSON.stringify({
    success: true,
    message: 'Data saved successfully'
  })).setMimeType(ContentService.MimeType.JSON);
}
```

**Importante**:
- Use a função `doPost` (não `doGet`) pois a API envia requisição POST
- Publique o script como "Web app" com acesso "Anyone" para que a API possa acessá-lo
- Os parâmetros vêm na URL como query string, mesmo sendo POST

## Uso da API

### Endpoint

```
POST /api/google-sheets
```

### Autenticação

Todas as requisições precisam do `API_TOKEN`. Você pode enviá-lo de 3 formas:

1. **Authorization Header** (recomendado):
```bash
Authorization: Bearer seu-token-aqui
```

2. **Query Parameter**:
```bash
?token=seu-token-aqui
```

3. **Request Body**:
```json
{
  "token": "seu-token-aqui",
  "user_id": "12345"
}
```

### Exemplo de Requisição

#### cURL

```bash
curl -X POST https://sua-api.com/api/google-sheets \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer seu-token-aqui" \
  -d '{
    "user_id": "12345",
    "event_name": "purchase",
    "item_id": "prod_abc",
    "quantity": 2,
    "price": 99.90
  }'
```

#### JavaScript (Fetch)

```javascript
const data = {
  user_id: "12345",
  event_name: "purchase",
  item_id: "prod_abc",
  quantity: 2,
  price: 99.90
};

const response = await fetch('https://sua-api.com/api/google-sheets', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer seu-token-aqui'
  },
  body: JSON.stringify(data)
});

const result = await response.json();
console.log(result);
```

#### Python

```python
import requests

url = "https://sua-api.com/api/google-sheets"
headers = {
    "Content-Type": "application/json",
    "Authorization": "Bearer seu-token-aqui"
}
data = {
    "user_id": "12345",
    "event_name": "purchase",
    "item_id": "prod_abc",
    "quantity": 2,
    "price": 99.90
}

response = requests.post(url, json=data, headers=headers)
print(response.json())
```

### Resposta de Sucesso

```json
{
  "success": true,
  "message": "Dados enviados ao Google Sheets com sucesso",
  "result": {
    "processed": true,
    "googleSheetsResponse": {
      "success": true,
      "message": "Data saved successfully"
    },
    "timestamp": "2025-12-04T10:30:00.000Z"
  }
}
```

### Resposta de Erro

```json
{
  "error": true,
  "url": "https://sua-api.com/api/google-sheets",
  "statusCode": 400,
  "statusMessage": "Dados são obrigatórios no corpo da requisição",
  "message": "Dados são obrigatórios no corpo da requisição",
  "data": {
    "originalError": "Dados são obrigatórios no corpo da requisição"
  }
}
```

## Campos Personalizados

A API aceita **qualquer campo JSON** no body da requisição. Todos os campos serão convertidos em query parameters e enviados ao Google Apps Script.

Exemplo:

```json
{
  "user_id": "12345",
  "event_name": "purchase",
  "item_id": "prod_abc",
  "quantity": 2,
  "custom_field_1": "valor1",
  "custom_field_2": "valor2",
  "outro_campo": "outro_valor"
}
```

Será convertido em:

```
?user_id=12345&event_name=purchase&item_id=prod_abc&quantity=2&custom_field_1=valor1&custom_field_2=valor2&outro_campo=outro_valor
```

## Estrutura da Planilha Sugerida

| Timestamp | user_id | event_name | item_id | quantity | price |
|-----------|---------|------------|---------|----------|-------|
| 2025-12-04 10:30 | 12345 | purchase | prod_abc | 2 | 99.90 |

## Códigos de Status HTTP

- `200` - Sucesso
- `400` - Dados inválidos ou ausentes
- `401` - Não autorizado (token inválido)
- `502` - Erro ao conectar com Google Sheets
- `503` - Serviço não configurado (GOOGLE_SHEETS_URL ausente)
- `500` - Erro interno do servidor

## Logs

A API gera logs detalhados para debug:

```
📥 Dados recebidos para Google Sheets: {...}
📊 Processando dados para envio ao Google Sheets
🔗 Enviando para Google Sheets: https://script.google.com/...
📋 Parâmetros: user_id=12345&event_name=purchase...
✅ Google Sheets respondeu com status 200
✅ Dados enviados ao Google Sheets com sucesso
```

## Troubleshooting

### Erro 503: "Serviço Google Sheets não configurado"
- Verifique se a variável `GOOGLE_SHEETS_URL` está configurada no `.env`

### Erro 502: "Erro ao conectar com Google Sheets"
- Verifique se a URL do Google Apps Script está correta
- Verifique se o script está publicado como "Web app"
- Verifique se o acesso está configurado para "Anyone"

### Erro 401: "Não autorizado"
- Verifique se o `API_TOKEN` está correto
- Verifique se está enviando o token no header, query param ou body

### Dados não aparecem na planilha
- Verifique os logs do Google Apps Script (View > Logs)
- Verifique se o script está tratando corretamente os parâmetros
- Verifique se a planilha está acessível pelo script

## Segurança

- A API aplica **rate limiting** (10.000 req/5min por padrão)
- Todas as requisições requerem **autenticação com token**
- Logs detalhados para auditoria
- Validação de dados antes do envio

## Performance

- Requisições assíncronas
- Timeout configurável
- Rate limiting para prevenir sobrecarga
- Logs de performance para monitoramento
