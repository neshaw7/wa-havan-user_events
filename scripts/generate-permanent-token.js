#!/usr/bin/env node

const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');

function generatePermanentToken() {
  console.log('🔐 Gerando token JWT permanente...');
  
  // Carregar chave privada
  const privateKeyPath = process.env.RSA_PRIVATE_KEY_PATH || path.join(__dirname, '..', 'keys', 'private.pem');
  
  if (!fs.existsSync(privateKeyPath)) {
    console.error('❌ Chave privada não encontrada:', privateKeyPath);
    console.log('Execute primeiro: npm run generate-rsa-keys');
    process.exit(1);
  }

  const privateKey = fs.readFileSync(privateKeyPath);
  
  // Obter clientId dos argumentos ou usar padrão
  const clientId = process.argv[2] || 'production-client';
  const scopes = process.argv[3] ? process.argv[3].split(',') : ['api:read', 'api:write', 'webhook:receive'];
  
  console.log(`👤 Cliente: ${clientId}`);
  console.log(`🔑 Escopos: ${scopes.join(', ')}`);
  
  // Payload do token (SEM expiração)
  const payload = {
    sub: clientId,
    scope: scopes,
    permanent: true
  };

  // Opções de assinatura (SEM expiresIn = permanente)
  const options = {
    algorithm: 'RS256',
    issuer: 'wa-havan-api',
    audience: 'wa-havan-clients',
    jwtid: `permanent_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  };

  try {
    const token = jwt.sign(payload, privateKey, options);
    
    console.log('');
    console.log('✅ Token JWT permanente gerado com sucesso!');
    console.log('');
    console.log('=== TOKEN JWT PERMANENTE ===');
    console.log(token);
    console.log('=== FIM TOKEN ===');
    console.log('');
    console.log('📋 Informações do Token:');
    console.log(`- Cliente: ${clientId}`);
    console.log(`- Escopos: ${scopes.join(', ')}`);
    console.log('- Expiração: NUNCA (permanente)');
    console.log('- Algoritmo: RS256');
    console.log('');
    console.log('📖 Como usar:');
    console.log('Authorization: Bearer ' + token);
    console.log('');
    console.log('⚠️  AVISO DE SEGURANÇA:');
    console.log('- Este token NUNCA expira - mantenha-o seguro!');
    console.log('- Se comprometido, você precisará revogar manualmente');
    console.log('- Use apenas em ambientes seguros de produção');
    
  } catch (error) {
    console.error('❌ Erro ao gerar token:', error.message);
    process.exit(1);
  }
}

if (require.main === module) {
  generatePermanentToken();
}

module.exports = { generatePermanentToken };