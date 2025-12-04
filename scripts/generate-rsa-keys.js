#!/usr/bin/env node

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

function generateRSAKeyPair() {
  console.log('🔐 Gerando par de chaves RSA...');
  
  const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048, // Tamanho da chave em bits
    publicKeyEncoding: {
      type: 'spki',
      format: 'pem'
    },
    privateKeyEncoding: {
      type: 'pkcs8',
      format: 'pem'
    }
  });

  // Criar diretório keys se não existir
  const keysDir = path.join(__dirname, '..', 'keys');
  if (!fs.existsSync(keysDir)) {
    fs.mkdirSync(keysDir, { recursive: true });
    console.log('📁 Diretório keys/ criado');
  }

  // Salvar chaves
  const privateKeyPath = path.join(keysDir, 'private.pem');
  const publicKeyPath = path.join(keysDir, 'public.pem');

  fs.writeFileSync(privateKeyPath, privateKey);
  fs.writeFileSync(publicKeyPath, publicKey);

  console.log('✅ Chaves RSA geradas com sucesso!');
  console.log(`🔒 Chave privada: ${privateKeyPath}`);
  console.log(`🔓 Chave pública: ${publicKeyPath}`);
  console.log('');
  console.log('🚨 IMPORTANTE:');
  console.log('- A chave privada DEVE ficar APENAS no servidor');
  console.log('- A chave pública pode ser compartilhada com clientes');
  console.log('- Adicione keys/ ao .gitignore para não commitar as chaves');
  console.log('');
  console.log('📝 Próximos passos:');
  console.log('1. Adicionar ao .env:');
  console.log(`   RSA_PRIVATE_KEY_PATH=${privateKeyPath}`);
  console.log(`   RSA_PUBLIC_KEY_PATH=${publicKeyPath}`);
  console.log('2. Distribuir chave pública para clientes que precisam gerar tokens');

  // Exibir as chaves para configuração
  console.log('');
  console.log('=== CHAVE PÚBLICA (para clientes) ===');
  console.log(publicKey);
  console.log('=== FIM CHAVE PÚBLICA ===');
}

if (require.main === module) {
  generateRSAKeyPair();
}

module.exports = { generateRSAKeyPair };