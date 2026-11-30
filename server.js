// Rodar localmente: node server.js  (lê variáveis do ambiente ou de .env.local)
const fs = require('fs');
if (fs.existsSync('.env.local')) {
  for (const l of fs.readFileSync('.env.local', 'utf8').split('\n')) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(l);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^"|"$/g, '');
  }
}
const app = require('./src/app');
const porta = Number(process.env.PORT || 3000);
app.listen(porta, () => console.log(`MeuZapi rodando em http://localhost:${porta}`));
