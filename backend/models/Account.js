const { query } = require('../config/database');

class Account {
  static async findByUserId(usuario_id) {
    const result = await query('SELECT * FROM contas WHERE usuario_id = $1', [usuario_id]);
    return result.rows[0] || null;
  }
  
  static async findByNumero(numero_conta) {
    const result = await query('SELECT * FROM contas WHERE numero_conta = $1', [numero_conta]);
    return result.rows[0] || null;
  }
  
  static async getSaldo(usuario_id) {
    const account = await this.findByUserId(usuario_id);
    return account ? parseFloat(account.saldo) : 0;
  }
  
  static async updateSaldo(conta_id, valor) {
    await query(
      'UPDATE contas SET saldo = saldo + $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      [valor, conta_id]
    );
  }
  
  static async getHistorico(conta_id, limit = 10) {
    const result = await query(
      'SELECT * FROM transacoes WHERE conta_id = $1 ORDER BY data_transacao DESC LIMIT $2',
      [conta_id, limit]
    );
    return result.rows;
  }
}

module.exports = Account;
