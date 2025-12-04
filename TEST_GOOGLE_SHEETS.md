# Como Testar a Integração com Google Sheets

## Pré-requisitos

1. Instalar dependências:
```bash
npm install
```

2. Configurar o arquivo `.env`:
```bash
cp .env.example .env
```

3. Editar o `.env` e configurar:
```env
# URL do seu Google Apps Script
GOOGLE_SHEETS_URL=https://script.google.com/macros/s/AKfycbzsDqxQJ2lrhHay0U--5kFlI9iWP4BTPi09oH2aIZxunYfNdksSBwpGIjGP7CyMAnWG/exec

# Seu token de autenticação
API_TOKEN=seu-token-seguro-aqui
```

## Iniciar o Servidor

```bash
# Modo desenvolvimento (com hot-reload)
npm run dev

# Ou modo produção
npm run build
npm start
```

O servidor iniciará em `http://localhost:3000` (ou a porta configurada no `.env`).

## Testar o Endpoint

### 1. Teste com cURL

```bash
curl -X POST http://localhost:3000/api/google-sheets \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer seu-token-seguro-aqui" \
  -d '{
    "user_id": "teste",
    "event_name": "teste_evento",
    "item_id": "teste_id_produto",
    "quantity": "qtd_produto"
  }'
```

### 2. Teste com Postman

**URL**: `http://localhost:3000/api/google-sheets`

**Method**: `POST`

**Headers**:
```
Content-Type: application/json
Authorization: Bearer seu-token-seguro-aqui
```

**Body** (raw JSON):
```json
{
  "user_id": "teste",
  "event_name": "teste_evento",
  "item_id": "teste_id_produto",
  "quantity": "qtd_produto"
}
```

### 3. Teste com JavaScript (Node.js)

Crie um arquivo `test.js`:

```javascript
const testGoogleSheets = async () => {
  const data = {
    user_id: "teste",
    event_name: "teste_evento",
    item_id: "teste_id_produto",
    quantity: "qtd_produto"
  };

  try {
    const response = await fetch('http://localhost:3000/api/google-sheets', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer seu-token-seguro-aqui'
      },
      body: JSON.stringify(data)
    });

    const result = await response.json();
    console.log('Status:', response.status);
    console.log('Response:', JSON.stringify(result, null, 2));
  } catch (error) {
    console.error('Error:', error.message);
  }
};

testGoogleSheets();
```

Execute:
```bash
node test.js
```

## Resposta Esperada

### Sucesso (200)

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

### Erro - Token Inválido (401)

```json
{
  "success": false,
  "message": "Token inválido ou ausente"
}
```

### Erro - Dados Vazios (400)

```json
{
  "error": true,
  "statusCode": 400,
  "message": "Dados são obrigatórios no corpo da requisição"
}
```

### Erro - Serviço Não Configurado (503)

```json
{
  "error": true,
  "statusCode": 503,
  "message": "Serviço Google Sheets não configurado"
}
```

## Verificar Logs do Servidor

Durante os testes, monitore os logs do servidor para ver detalhes:

```
📥 Dados recebidos para Google Sheets: { timestamp: '...', fields: [...] }
📊 Processando dados para envio ao Google Sheets
🔗 Enviando para Google Sheets: https://script.google.com/...
📋 Parâmetros: user_id=teste&event_name=teste_evento...
✅ Google Sheets respondeu com status 200
✅ Dados enviados ao Google Sheets com sucesso
```

## Verificar na Planilha

Após o teste bem-sucedido, verifique se os dados apareceram na sua planilha do Google Sheets com os valores:

| Timestamp | user_id | event_name | item_id | quantity |
|-----------|---------|------------|---------|----------|
| 2025-12-04... | teste | teste_evento | teste_id_produto | qtd_produto |

## Troubleshooting

### Erro de conexão com Google Sheets

1. Verifique se a URL do Google Apps Script está correta
2. Verifique se o script está publicado como "Web app"
3. Verifique se o acesso está configurado para "Anyone"
4. Teste a URL diretamente no navegador

### Servidor não inicia

1. Verifique se a porta 3000 está disponível
2. Verifique se o MongoDB está rodando (se necessário)
3. Verifique as variáveis de ambiente no `.env`

### Token não funciona

1. Verifique se o `API_TOKEN` no `.env` está correto
2. Verifique se está enviando o token no formato `Bearer <token>`
3. Verifique se não há espaços extras no token

## Scripts Disponíveis

```bash
npm run dev           # Desenvolvimento com hot-reload
npm run dev:debug     # Desenvolvimento com debugger
npm run build         # Build para produção
npm start             # Iniciar servidor produção
npm run type-check    # Verificar tipos TypeScript
npm run clean         # Limpar arquivos compilados
```
