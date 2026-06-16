const { query } = require('../config/database');
const bcrypt = require('bcrypt');

function gerarChavePixAleatoria() {
    const chars = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
    let result = '';
    for (let i = 0; i < 32; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
}

class User {
    static async create(userData) {
        const { nome_completo, cpf, data_nascimento, email, telefone, endereco, senha } = userData;
        
        const senha_hash = await bcrypt.hash(senha, 10);
        const chavePix = gerarChavePixAleatoria();
        
        // Insert user
        const userResult = await query(
            'INSERT INTO usuarios (nome_completo, cpf, data_nascimento, email, telefone, endereco, senha_hash, chave_pix_aleatoria) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id',
            [nome_completo, cpf, data_nascimento, email, telefone, endereco, senha_hash, chavePix]
        );
        const userId = userResult.rows[0].id;
        
        // Insert into chaves_pix_historico
        await query(
            'INSERT INTO chaves_pix_historico (usuario_id, chave) VALUES ($1, $2)',
            [userId, chavePix]
        );
        
        // Create account
        const conta_numero = Math.floor(10000 + Math.random() * 90000) + '-' + Math.floor(Math.random() * 10);
        await query(
            'INSERT INTO contas (usuario_id, numero_conta, agencia, tipo_conta, saldo, status) VALUES ($1, $2, $3, $4, $5, $6)',
            [userId, conta_numero, '0001', 'corrente', 200.00, 'ativa']
        );
        
        // Create config
        await query(
            'INSERT INTO configuracoes (usuario_id, notificacoes_email, notificacoes_sms, tema) VALUES ($1, $2, $3, $4)',
            [userId, true, true, 'claro']
        );
        
        return userId;
    }
    
    static async findByEmail(email) {
        const result = await query('SELECT * FROM usuarios WHERE email = $1', [email]);
        return result.rows[0] || null;
    }
    
    static async findByCpf(cpf) {
        const result = await query('SELECT * FROM usuarios WHERE cpf = $1', [cpf]);
        return result.rows[0] || null;
    }
    
    static async findById(id) {
        const result = await query('SELECT * FROM usuarios WHERE id = $1', [id]);
        const user = result.rows[0];
        if (!user) return null;
        
        // Get chaves_pix_historico
        const chavesResult = await query('SELECT * FROM chaves_pix_historico WHERE usuario_id = $1 ORDER BY data_geracao DESC', [id]);
        user.chaves_pix_historico = chavesResult.rows;
        return user;
    }
    
    static async findByPixKey(chave, tipo) {
        if (tipo === 'cpf') {
            const result = await query('SELECT * FROM usuarios WHERE cpf = $1', [chave]);
            return result.rows[0] || null;
        }
        if (tipo === 'email') {
            const result = await query('SELECT * FROM usuarios WHERE email = $1', [chave]);
            return result.rows[0] || null;
        }
        if (tipo === 'telefone') {
            const result = await query('SELECT * FROM usuarios WHERE telefone = $1', [chave]);
            return result.rows[0] || null;
        }
        if (tipo === 'aleatoria') {
            let result = await query('SELECT * FROM usuarios WHERE chave_pix_aleatoria = $1', [chave]);
            if (result.rows[0]) return result.rows[0];
            result = await query('SELECT u.* FROM usuarios u JOIN chaves_pix_historico cph ON u.id = cph.usuario_id WHERE cph.chave = $1', [chave]);
            return result.rows[0] || null;
        }
        return null;
    }
    
    static async update(id, userData) {
        const fields = [];
        const values = [];
        let idx = 1;
        
        for (const [key, value] of Object.entries(userData)) {
            if (['nome_completo', 'cpf', 'data_nascimento', 'email', 'telefone', 'endereco', 'foto_perfil', 'twofa_enabled', 'twofa_secret'].includes(key)) {
                fields.push(`${key} = $${idx}`);
                values.push(value);
                idx++;
            }
        }
        
        if (fields.length === 0) return;
        
        fields.push(`updated_at = CURRENT_TIMESTAMP`);
        values.push(id);
        
        await query(
            `UPDATE usuarios SET ${fields.join(', ')} WHERE id = $${idx}`,
            values
        );
    }
    
    static async gerarNovaChavePix(id) {
        const novaChave = gerarChavePixAleatoria();
        
        await query(
            'UPDATE usuarios SET chave_pix_aleatoria = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
            [novaChave, id]
        );
        
        await query(
            'INSERT INTO chaves_pix_historico (usuario_id, chave) VALUES ($1, $2)',
            [id, novaChave]
        );
        
        return novaChave;
    }
    
    static async updatePassword(id, novaSenha) {
        const senha_hash = await bcrypt.hash(novaSenha, 10);
        await query(
            'UPDATE usuarios SET senha_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
            [senha_hash, id]
        );
    }
}

module.exports = User;
