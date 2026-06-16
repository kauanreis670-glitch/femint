const { query } = require('../config/database');

class Transaction {
  static async create(conta_id, tipo, valor, descricao) {
    const result = await query(
      'INSERT INTO transacoes (conta_id, tipo, valor, descricao) VALUES ($1, $2, $3, $4) RETURNING id',
      [conta_id, tipo, valor, descricao]
    );
    return result.rows[0].id;
  }
  
  static async findByContaId(conta_id) {
    const result = await query('SELECT * FROM transacoes WHERE conta_id = $1', [conta_id]);
    return result.rows;
  }
  
  static async createPIX(data) {
    const { transacao_id, chave_pix, tipo_chave, beneficiario_nome } = data;
    await query(
      'INSERT INTO pix (transacao_id, chave_pix, tipo_chave, beneficiario_nome) VALUES ($1, $2, $3, $4)',
      [transacao_id, chave_pix, tipo_chave, beneficiario_nome]
    );
  }
  
  static async getPIXHistorico(conta_id) {
    const result = await query(
      'SELECT t.*, p.chave_pix, p.tipo_chave, p.beneficiario_nome, p.comprovante_path FROM transacoes t LEFT JOIN pix p ON t.id = p.transacao_id WHERE t.conta_id = $1 AND t.tipo = $2 ORDER BY t.data_transacao DESC',
      [conta_id, 'pix']
    );
    return result.rows;
  }
}

module.exports = Transaction;
