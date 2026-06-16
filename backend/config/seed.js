const bcrypt = require('bcrypt');
const { query } = require('./database');

function gerarChavePixAleatoria() {
    const chars = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
    let result = '';
    for (let i = 0; i < 32; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
}

async function seedDatabase() {
    console.log('Inicializando banco de dados...');

    // Cria as tabelas se não existirem
    await query(`
        CREATE TABLE IF NOT EXISTS usuarios (
            id SERIAL PRIMARY KEY,
            nome_completo VARCHAR(255) NOT NULL,
            cpf VARCHAR(14) NOT NULL UNIQUE,
            data_nascimento DATE NOT NULL,
            email VARCHAR(255) NOT NULL UNIQUE,
            telefone VARCHAR(20) NOT NULL,
            endereco TEXT NOT NULL,
            senha_hash VARCHAR(255) NOT NULL,
            foto_perfil VARCHAR(255) DEFAULT NULL,
            twofa_enabled BOOLEAN DEFAULT FALSE,
            twofa_secret VARCHAR(255) DEFAULT NULL,
            chave_pix_aleatoria VARCHAR(255),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `);

    await query(`
        CREATE TABLE IF NOT EXISTS chaves_pix_historico (
            id SERIAL PRIMARY KEY,
            usuario_id INTEGER NOT NULL,
            chave VARCHAR(255) NOT NULL,
            data_geracao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
        )
    `);

    await query(`
        CREATE TABLE IF NOT EXISTS contas (
            id SERIAL PRIMARY KEY,
            usuario_id INTEGER NOT NULL,
            numero_conta VARCHAR(20) NOT NULL UNIQUE,
            agencia VARCHAR(10) NOT NULL,
            tipo_conta VARCHAR(20) NOT NULL DEFAULT 'corrente',
            saldo NUMERIC(15,2) NOT NULL DEFAULT 0.00,
            status VARCHAR(20) NOT NULL DEFAULT 'ativa',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
        )
    `);

    await query(`
        CREATE TABLE IF NOT EXISTS cartoes (
            id SERIAL PRIMARY KEY,
            conta_id INTEGER NOT NULL,
            numero_cartao VARCHAR(20) NOT NULL UNIQUE,
            nome_impresso VARCHAR(255) NOT NULL,
            validade VARCHAR(7) NOT NULL,
            cvv VARCHAR(4) NOT NULL,
            tipo VARCHAR(20) NOT NULL,
            limite NUMERIC(15,2) NOT NULL DEFAULT 5000.00,
            limite_disponivel NUMERIC(15,2) NOT NULL DEFAULT 5000.00,
            status VARCHAR(20) NOT NULL DEFAULT 'ativo',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (conta_id) REFERENCES contas(id) ON DELETE CASCADE
        )
    `);

    await query(`
        CREATE TABLE IF NOT EXISTS transacoes (
            id SERIAL PRIMARY KEY,
            conta_id INTEGER NOT NULL,
            tipo VARCHAR(50) NOT NULL,
            valor NUMERIC(15,2) NOT NULL,
            descricao TEXT,
            data_transacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (conta_id) REFERENCES contas(id)
        )
    `);

    await query(`
        CREATE TABLE IF NOT EXISTS pix (
            id SERIAL PRIMARY KEY,
            transacao_id INTEGER NOT NULL,
            chave_pix VARCHAR(255) NOT NULL,
            tipo_chave VARCHAR(20) NOT NULL,
            beneficiario_nome VARCHAR(255) NOT NULL,
            comprovante_path VARCHAR(255),
            FOREIGN KEY (transacao_id) REFERENCES transacoes(id)
        )
    `);

    await query(`
        CREATE TABLE IF NOT EXISTS transferencias (
            id SERIAL PRIMARY KEY,
            transacao_id INTEGER NOT NULL,
            tipo_transferencia VARCHAR(20) NOT NULL,
            agencia_destino VARCHAR(10) NOT NULL,
            conta_destino VARCHAR(20) NOT NULL,
            banco_destino VARCHAR(100),
            nome_beneficiario VARCHAR(255) NOT NULL,
            agendado BOOLEAN DEFAULT FALSE,
            data_agendada DATE,
            FOREIGN KEY (transacao_id) REFERENCES transacoes(id)
        )
    `);

    await query(`
        CREATE TABLE IF NOT EXISTS pagamentos (
            id SERIAL PRIMARY KEY,
            transacao_id INTEGER NOT NULL,
            codigo_barras VARCHAR(44) NOT NULL,
            data_vencimento DATE NOT NULL,
            beneficiario VARCHAR(255) NOT NULL,
            FOREIGN KEY (transacao_id) REFERENCES transacoes(id)
        )
    `);

    await query(`
        CREATE TABLE IF NOT EXISTS emprestimos (
            id SERIAL PRIMARY KEY,
            usuario_id INTEGER NOT NULL,
            conta_id INTEGER NOT NULL,
            valor NUMERIC(15,2) NOT NULL,
            taxa_juros NUMERIC(5,2) NOT NULL,
            parcelas INTEGER NOT NULL,
            valor_parcela NUMERIC(15,2) NOT NULL,
            valor_total NUMERIC(15,2) NOT NULL,
            parcela_atual INTEGER NOT NULL DEFAULT 0,
            status VARCHAR(20) NOT NULL DEFAULT 'ativo',
            data_solicitacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
            FOREIGN KEY (conta_id) REFERENCES contas(id)
        )
    `);

    await query(`
        CREATE TABLE IF NOT EXISTS investimentos (
            id SERIAL PRIMARY KEY,
            usuario_id INTEGER NOT NULL,
            tipo_investimento VARCHAR(50) NOT NULL,
            valor_investido NUMERIC(15,2) NOT NULL,
            taxa_rendimento NUMERIC(5,2) NOT NULL,
            data_aplicacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            data_vencimento DATE,
            status VARCHAR(20) NOT NULL DEFAULT 'ativo',
            FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
        )
    `);

    await query(`
        CREATE TABLE IF NOT EXISTS logs_acesso (
            id SERIAL PRIMARY KEY,
            usuario_id INTEGER NOT NULL,
            ip_address VARCHAR(45),
            user_agent TEXT,
            data_acesso TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            sucesso BOOLEAN NOT NULL
        )
    `);

    await query(`
        CREATE TABLE IF NOT EXISTS configuracoes (
            id SERIAL PRIMARY KEY,
            usuario_id INTEGER NOT NULL,
            notificacoes_email BOOLEAN DEFAULT TRUE,
            notificacoes_sms BOOLEAN DEFAULT TRUE,
            tema VARCHAR(20) DEFAULT 'claro',
            FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
        )
    `);

    // Só insere dados demo se não houver usuários
    const usersCheck = await query('SELECT COUNT(*) FROM usuarios');
    if (parseInt(usersCheck.rows[0].count) > 0) {
        console.log('Banco de dados já inicializado.');
        return;
    }

    const chaveJoao = gerarChavePixAleatoria();
    const chaveMaria = gerarChavePixAleatoria();

    const user1Result = await query(
        'INSERT INTO usuarios (nome_completo, cpf, data_nascimento, email, telefone, endereco, senha_hash, chave_pix_aleatoria) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id',
        ['João da Silva', '123.456.789-00', '1990-01-01', 'joao@exemplo.com', '(11) 98765-4321', 'Rua das Flores, 123 - São Paulo/SP', await bcrypt.hash('123456', 10), chaveJoao]
    );
    const userId1 = user1Result.rows[0].id;

    const user2Result = await query(
        'INSERT INTO usuarios (nome_completo, cpf, data_nascimento, email, telefone, endereco, senha_hash, chave_pix_aleatoria) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id',
        ['Maria Souza', '987.654.321-00', '1995-05-15', 'maria@exemplo.com', '(11) 91234-5678', 'Av. Paulista, 456 - São Paulo/SP', await bcrypt.hash('123456', 10), chaveMaria]
    );
    const userId2 = user2Result.rows[0].id;

    await query('INSERT INTO chaves_pix_historico (usuario_id, chave) VALUES ($1, $2)', [userId1, chaveJoao]);
    await query('INSERT INTO chaves_pix_historico (usuario_id, chave) VALUES ($1, $2)', [userId2, chaveMaria]);

    const conta1 = await query(
        'INSERT INTO contas (usuario_id, numero_conta, agencia, tipo_conta, saldo, status) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id',
        [userId1, '12345-6', '0001', 'corrente', 200.00, 'ativa']
    );

    await query(
        'INSERT INTO contas (usuario_id, numero_conta, agencia, tipo_conta, saldo, status) VALUES ($1, $2, $3, $4, $5, $6)',
        [userId2, '65432-1', '0001', 'corrente', 200.00, 'ativa']
    );

    await query(
        'INSERT INTO cartoes (conta_id, numero_cartao, nome_impresso, validade, cvv, tipo, limite, limite_disponivel, status) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)',
        [conta1.rows[0].id, '5155 3210 9876 5432', 'JOÃO DA SILVA', '12/28', '123', 'fisico', 5000.00, 5000.00, 'ativo']
    );

    await query(
        'INSERT INTO configuracoes (usuario_id, notificacoes_email, notificacoes_sms, tema) VALUES ($1, $2, $3, $4)',
        [userId1, true, true, 'claro']
    );
    await query(
        'INSERT INTO configuracoes (usuario_id, notificacoes_email, notificacoes_sms, tema) VALUES ($1, $2, $3, $4)',
        [userId2, true, true, 'claro']
    );

    console.log('✅ Banco de dados inicializado!');
}

module.exports = { seedDatabase };

if (require.main === module) {
    seedDatabase().catch(err => {
        console.error('Erro ao inicializar banco:', err);
        process.exit(1);
    });
}