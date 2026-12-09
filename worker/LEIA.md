# Worker de login da Arena (Cloudflare, grátis)

O servidor de login do Showdown recusa pedidos vindos de outros sites. Este Worker só repassa o login: não guarda nem registra nada.

## Publicar pelo celular (painel da Cloudflare)
1. Criar conta em dash.cloudflare.com (grátis).
2. Workers & Pages → Create → Create Worker → nome `orbe-showdown-login` → Deploy.
3. Edit code → apagar tudo → colar o conteúdo de `worker.js` → Deploy.
4. Copiar o endereço (`https://orbe-showdown-login.<seu-usuario>.workers.dev`) e colar no campo "Endereço do Worker" da Arena. Fica salvo no navegador.

## Publicar pelo PC
`npx wrangler login` e depois `npx wrangler deploy` nesta pasta.

Testar local sem conta: `npx wrangler dev --port 8787` e usar `http://127.0.0.1:8787` na Arena aberta em `http://localhost:8780/jogar.html`.
