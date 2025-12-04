# Fluxo de Integração Google Sheets

## Como Funciona

```
┌─────────────────────────────────────────────────────────────────┐
│                    FLUXO COMPLETO                                 │
└─────────────────────────────────────────────────────────────────┘

1. Cliente envia JSON via HTTP POST
   ↓
   POST /api/google-sheets
   Headers: Authorization: Bearer <token>
   Body: {
     "event_name": "add_to_cart",
     "quantity": 2,
     "user_id": "12345",
     ...
   }

2. API valida autenticação e dados
   ↓
   - Verifica API_TOKEN
   - Valida se body não está vazio
   - Rate limiting aplicado

3. API constrói URL com query parameters
   ↓
   URL: https://script.google.com/macros/s/.../exec?event_name=add_to_cart&quantity=2&user_id=12345

4. API faz requisição POST com dados na URL
   ↓
   POST https://script.google.com/macros/s/.../exec?event_name=add_to_cart&quantity=2

5. Google Apps Script processa (função doPost)
   ↓
   - Extrai parâmetros da URL (e.parameter)
   - Insere linha na planilha
   - Retorna resposta JSON

6. API retorna resposta ao cliente
   ↓
   {
     "success": true,
     "message": "Dados enviados ao Google Sheets com sucesso",
     "result": {...}
   }
```

## Exemplo Prático

### 1. Cliente envia dados

```bash
curl -X POST http://localhost:3000/api/google-sheets \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer meu-token-123" \
  -d '{
    "event_name": "add_to_cart",
    "quantity": 2,
    "user_id": "12345",
    "item_id": "prod-abc"
  }'
```

### 2. API recebe e processa

```
📥 Dados recebidos para Google Sheets: { event_name, quantity, user_id, item_id }
📊 Processando dados para envio ao Google Sheets
```

### 3. API monta URL

```
URL final:
https://script.google.com/macros/s/AKfycbz.../exec?event_name=add_to_cart&quantity=2&user_id=12345&item_id=prod-abc
```

### 4. API faz POST para Google Sheets

```
🔗 Enviando para Google Sheets (POST): https://script.google.com/...
📋 Parâmetros na URL: event_name=add_to_cart&quantity=2&user_id=12345&item_id=prod-abc
```

### 5. Google Apps Script recebe

```javascript
function doPost(e) {
  // e.parameter = {
  //   event_name: "add_to_cart",
  //   quantity: "2",
  //   user_id: "12345",
  //   item_id: "prod-abc"
  // }

  const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  const params = e.parameter;

  sheet.appendRow([
    new Date(),
    params.event_name,
    params.quantity,
    params.user_id,
    params.item_id
  ]);

  return ContentService.createTextOutput(JSON.stringify({
    success: true
  })).setMimeType(ContentService.MimeType.JSON);
}
```

### 6. Planilha atualizada

| Timestamp | event_name | quantity | user_id | item_id |
|-----------|------------|----------|---------|---------|
| 2025-12-04 10:30 | add_to_cart | 2 | 12345 | prod-abc |

### 7. API retorna sucesso

```json
{
  "success": true,
  "message": "Dados enviados ao Google Sheets com sucesso",
  "result": {
    "processed": true,
    "googleSheetsResponse": {
      "success": true
    },
    "timestamp": "2025-12-04T13:30:00.000Z"
  }
}
```

## Pontos Importantes

✅ **Método HTTP**: POST (da sua API para o Google Sheets)

✅ **Dados na URL**: Sim, todos os campos JSON são convertidos em query parameters na URL

✅ **Apps Script**: Use `doPost(e)` e leia `e.parameter`

✅ **Autenticação**: Sua API requer `API_TOKEN`, mas o Google Sheets é público (configurado como "Anyone")

✅ **Campos Dinâmicos**: Qualquer campo JSON que você enviar será convertido em query parameter

## Exemplo com Mais Campos

```json
{
  "event_name": "purchase",
  "user_id": "67890",
  "item_id": "prod-xyz",
  "quantity": 5,
  "price": 99.90,
  "currency": "BRL",
  "payment_method": "credit_card",
  "custom_field": "valor_customizado"
}
```

Será convertido em:

```
POST https://script.google.com/macros/s/.../exec?event_name=purchase&user_id=67890&item_id=prod-xyz&quantity=5&price=99.90&currency=BRL&payment_method=credit_card&custom_field=valor_customizado
```

Todos esses campos estarão disponíveis em `e.parameter` no Google Apps Script!
