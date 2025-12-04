#!/usr/bin/env node

const crypto = require('crypto');

function generateSecureToken() {
  const tokenLength = 64;
  const token = crypto.randomBytes(tokenLength).toString('hex');
  return token;
}

const token = generateSecureToken();
console.log(token);