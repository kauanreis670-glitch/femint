const User = require('../models/User');
const { query } = require('../config/database');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

exports.register = async (req, res) => {
    try {
        const { nome_completo, cpf, data_nascimento, email, telefone, endereco, senha, confirmar_senha } = req.body;
        
        if (senha !== confirmar_senha) {
            return res.status(400).json({ error: 'Senhas não conferem' });
        }
        
        const existingEmail = await User.findByEmail(email);
        if (existingEmail) {
            return res.status(400).json({ error: 'E-mail já cadastrado' });
        }
        
        const existingCpf = await User.findByCpf(cpf);
        if (existingCpf) {
            return res.status(400).json({ error: 'CPF já cadastrado' });
        }
        
        const userId = await User.create({ nome_completo, cpf, data_nascimento, email, telefone, endereco, senha });
        
        const token = jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: '24h' });
        
        // Registra log de acesso
        await query(
            'INSERT INTO logs_acesso (usuario_id, ip_address, user_agent, sucesso) VALUES ($1, $2, $3, $4)',
            [userId, req.ip, req.get('User-Agent'), true]
        );
        
        res.status(201).json({ message: 'Cadastro realizado com sucesso', token });
    } catch (error) {
        console.error('Erro no cadastro:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
};

exports.login = async (req, res) => {
    try {
        const { identificador, senha, lembrar } = req.body;
        
        let user = await User.findByEmail(identificador);
        if (!user) {
            user = await User.findByCpf(identificador);
        }
        
        if (!user) {
            await query(
                'INSERT INTO logs_acesso (usuario_id, ip_address, user_agent, sucesso) VALUES ($1, $2, $3, $4)',
                [0, req.ip, req.get('User-Agent'), false]
            );
            return res.status(401).json({ error: 'Credenciais inválidas' });
        }
        
        const passwordMatch = await bcrypt.compare(senha, user.senha_hash);
        
        if (!passwordMatch) {
            await query(
                'INSERT INTO logs_acesso (usuario_id, ip_address, user_agent, sucesso) VALUES ($1, $2, $3, $4)',
                [user.id, req.ip, req.get('User-Agent'), false]
            );
            return res.status(401).json({ error: 'Credenciais inválidas' });
        }
        
        const expiresIn = lembrar ? '7d' : '24h';
        const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn });
        
        // Registra log de sucesso
        await query(
            'INSERT INTO logs_acesso (usuario_id, ip_address, user_agent, sucesso) VALUES ($1, $2, $3, $4)',
            [user.id, req.ip, req.get('User-Agent'), true]
        );
        
        res.json({ 
            message: 'Login realizado com sucesso', 
            token,
            user: {
                id: user.id,
                nome_completo: user.nome_completo,
                email: user.email
            }
        });
    } catch (error) {
        console.error('Erro no login:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
};
