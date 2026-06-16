# Digital Bank

Sistema de banco digital completo!

## Como hospedar no Vercel

1. Crie um repositório no GitHub e coloque todo o código lá
2. Crie uma conta no Vercel (https://vercel.com/)
3. No Vercel, clique em "New Project" e selecione seu repositório do GitHub
4. Adicione a variável de ambiente:
   - **Name**: `JWT_SECRET`
   - **Value**: Coloque uma senha segura (ex: `minha_chave_super_secreta_12345!`)
5. Clique em "Deploy" e aguarde!

## Usuários Demo

- E-mail: joao@exemplo.com | Senha: 123456
- E-mail: maria@exemplo.com | Senha: 123456

## Observação Importante

Os dados são armazenados em arquivos JSON no diretório `/tmp` no Vercel, então os dados serão RESETADOS cada vez que o servidor reiniciar (o Vercel "hiberna" o servidor depois de 15 minutos sem uso). Para dados permanentes, use um banco de dados real como MongoDB Atlas ou PostgreSQL!
