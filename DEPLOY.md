# Como hospedar este projeto

## 1. Instalar dependências
```bash
cd backend
npm install
```

## 2. Configurar variáveis de ambiente
Copie o arquivo `.env.example` para `.env` e preencha:
```bash
cp .env.example .env
```
Edite `.env` com uma chave JWT forte.

## 3. Inicializar dados
```bash
npm run seed
```

## 4. Iniciar o servidor
```bash
npm start
```

O servidor sobe na porta definida em PORT (padrão: 3000).
