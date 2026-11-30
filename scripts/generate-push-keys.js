'use strict';
// Run locally; copy the generated values to hosting env. Never commit output.
const keys=require('web-push').generateVAPIDKeys();
console.log('VAPID_PUBLIC_KEY='+keys.publicKey+'\nVAPID_PRIVATE_KEY='+keys.privateKey);
console.log('PUSH_CRON_SECRET='+require('node:crypto').randomBytes(32).toString('base64url'));
