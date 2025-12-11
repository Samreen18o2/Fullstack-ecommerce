#!/usr/bin/env node

/**
 * Generate a secure random JWT secret
 * Usage: node scripts/generate-secret.js
 */

const crypto = require('crypto');

// Generate a 64-character hex string (32 bytes)
const secret = crypto.randomBytes(32).toString('hex');

console.log('\n🔐 Generated JWT Secret:');
console.log('='.repeat(64));
console.log(secret);
console.log('='.repeat(64));
console.log('\n✅ Copy this value and use it as JWT_SECRET in your .env file');
console.log('⚠️  Keep this secret secure and never commit it to version control!\n');




