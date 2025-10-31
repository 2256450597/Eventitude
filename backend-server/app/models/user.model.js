const db = require('../../database');
const crypto = require('crypto');

// 生成盐
function generateSalt() {
    return crypto.randomBytes(16).toString('hex');
}

// 使用 PBKDF2 哈希密码
function hashPassword(password, salt) {
    return crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
}

// 生成会话令牌
function generateSessionToken() {
    return crypto.randomBytes(32).toString('hex');
}

const userModel = {
    // 创建用户（使用 crypto 和单独存储 salt）
    createUser: (userData) => {
        return new Promise((resolve, reject) => {
            const salt = generateSalt();
            const hashedPassword = hashPassword(userData.password, salt);
            
            const sql = `INSERT INTO users (first_name, last_name, email, password, salt, session_token) 
                         VALUES (?, ?, ?, ?, ?, NULL)`;
            
            console.log('🔧 Creating user with:', {
                email: userData.email,
                password_length: userData.password.length,
                salt: salt,
                hashed_password: hashedPassword
            });
            
            db.run(sql, [
                userData.first_name,
                userData.last_name,
                userData.email,
                hashedPassword,
                salt  // 单独存储 salt
            ], function(err) {
                if (err) {
                    console.error('❌ Error creating user:', err);
                    reject(err);
                } else {
                    console.log('✅ User created with ID:', this.lastID);
                    resolve({ user_id: this.lastID });
                }
            });
        });
    },

    // 通过邮箱查找用户
    findUserByEmail: (email) => {
        return new Promise((resolve, reject) => {
            console.log('🔍 Finding user by email:', email);
            db.get('SELECT * FROM users WHERE email = ?', [email], (err, row) => {
                if (err) {
                    console.error('❌ Error finding user by email:', err);
                    reject(err);
                } else {
                    if (row) {
                        console.log('✅ User found:', {
                            user_id: row.user_id,
                            email: row.email,
                            has_salt: !!row.salt,
                            has_session_token: !!row.session_token
                        });
                    } else {
                        console.log('❌ User not found for email:', email);
                    }
                    resolve(row);
                }
            });
        });
    },

    // 验证密码
    verifyPassword: (inputPassword, storedHash, salt) => {
        console.log('🔐 Verifying password with salt:', salt);
        const hashedInput = hashPassword(inputPassword, salt);
        const isValid = hashedInput === storedHash;
        console.log('🔐 Password verification result:', isValid);
        return isValid;
    },

    // 设置会话令牌
    setSessionToken: (userId, token) => {
        return new Promise((resolve, reject) => {
            console.log('🔑 Setting session token for user:', userId, 'Token:', token);
            
            db.run('UPDATE users SET session_token = ? WHERE user_id = ?', [token, userId], function(err) {
                if (err) {
                    console.error('❌ Error setting session token:', err);
                    reject(err);
                } else {
                    console.log('✅ Session token updated, rows affected:', this.changes);
                    if (this.changes === 0) {
                        console.warn('⚠️ No rows affected when setting session token for user:', userId);
                    }
                    resolve(this.changes);
                }
            });
        });
    },

    // 通过令牌查找用户
    findUserByToken: (token) => {
        return new Promise((resolve, reject) => {
            console.log('🔍 Searching for user with token:', token);
            
            if (!token || typeof token !== 'string' || token.trim() === '') {
                console.log('❌ Invalid token format');
                resolve(null);
                return;
            }
            
            db.get('SELECT * FROM users WHERE session_token = ?', [token], (err, row) => {
                if (err) {
                    console.error('❌ Database error in findUserByToken:', err);
                    reject(err);
                } else {
                    if (row) {
                        console.log('✅ User found by token:', {
                            user_id: row.user_id,
                            email: row.email
                        });
                    } else {
                        console.log('❌ No user found for token');
                    }
                    resolve(row);
                }
            });
        });
    },

    // 清除会话令牌
    clearSessionTokenByToken: (token) => {
        return new Promise((resolve, reject) => {
            console.log('🗑️ Clearing session token:', token);
            
            db.run('UPDATE users SET session_token = NULL WHERE session_token = ?', [token], function(err) {
                if (err) {
                    console.error('❌ Error clearing session token:', err);
                    reject(err);
                } else {
                    console.log('✅ Session token cleared, rows affected:', this.changes);
                    resolve(this.changes);
                }
            });
        });
    }
};

module.exports = userModel;