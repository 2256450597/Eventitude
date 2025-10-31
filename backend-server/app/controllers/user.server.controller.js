const userModel = require('../models/user.model');

// 密码复杂度验证函数
function validatePassword(password) {
    if (password.length < 8) {
        return 'Password too short';
    }
    if (password.length > 30) {
        return 'Password too long';
    }
    if (!/\d/.test(password)) {
        return 'Password must contain at least one number';
    }
    if (!/[A-Z]/.test(password)) {
        return 'Password must contain at least one uppercase letter';
    }
    if (!/[a-z]/.test(password)) {
        return 'Password must contain at least one lowercase letter';
    }
    if (!/[@$!%*?&]/.test(password)) {
        return 'Password must contain at least one special character (@$!%*?&)';
    }
    return null;
}

// POST /users - Create a new user
const create_account = async (req, res) => {
    console.log('📝 POST /users invoked');
    
    try {
        const { first_name, last_name, email, password } = req.body;
        
        // 验证逻辑
        if (!first_name || !last_name || !email || !password) {
            console.log('❌ Missing required fields');
            return res.status(400).json({ error_message: 'All fields are required' });
        }
        
        // 检查字段值不为空
        if (!first_name.trim() || !last_name.trim() || !email.trim() || !password.trim()) {
            console.log('❌ Fields cannot be empty');
            return res.status(400).json({ error_message: 'Fields cannot be empty' });
        }
        
        // 添加密码复杂度验证
        const passwordError = validatePassword(password);
        if (passwordError) {
            console.log('❌ Password validation failed:', passwordError);
            return res.status(400).json({ error_message: passwordError });
        }
        
        // 检查邮箱是否已存在
        console.log('🔍 Checking if email exists:', email);
        const existingUser = await userModel.findUserByEmail(email);
        if (existingUser) {
            console.log('❌ Email already exists');
            return res.status(400).json({ error_message: 'Email already exists' });
        }
        
        // 使用 model 中的方法创建用户
        console.log('👤 Creating user with email:', email);
        const result = await userModel.createUser({
            first_name: first_name,
            last_name: last_name,
            email: email,
            password: password  // 传递明文密码，模型会处理哈希
        });
        
        console.log('✅ User created successfully with ID:', result.user_id);
        return res.status(201).json({ user_id: result.user_id });

    } catch (err) {
        console.error('💥 Create user error:', err);
        return res.status(500).json({ error_message: 'Internal server error' });
    }
};

// POST /login - Login user
const login = async (req, res) => {
    console.log('🔐 POST /login invoked');
    console.log('📥 Request body:', JSON.stringify(req.body));
    
    try {
        // 1. 检查额外字段
        const allowedFields = ['email', 'password'];
        const extraFields = Object.keys(req.body).filter(key => !allowedFields.includes(key));
        
        if (extraFields.length > 0) {
            console.log('❌ Extra fields not allowed:', extraFields);
            return res.status(400).json({ 
                error_message: `Extra fields not allowed: ${extraFields.join(', ')}` 
            });
        }
        
        const { email, password } = req.body;
        
        // 2. 验证必填字段
        if (!email || !password) {
            console.log('❌ Email and password are required');
            return res.status(400).json({ error_message: 'Email and password are required' });
        }

        console.log('🔍 Looking for user with email:', email);
        const user = await userModel.findUserByEmail(email);
        console.log('🔍 User search result:', user ? 'User found' : 'User NOT found');
        if (!user) {
            console.log('❌ User not found for email:', email);
            console.log('⚠️ Sending error response: This email is not registered yet');
            const response = { error_message: 'This email is not registered yet' };
            console.log('📤 Error response:', JSON.stringify(response));
            return res.status(400).json(response);
        }

        console.log('✅ User found, checking password...');
        
        // 使用 model 中的方法验证密码（使用存储的 salt）
        const isValid = userModel.verifyPassword(password, user.password, user.salt);
        console.log('🔐 Password verification result:', isValid ? 'Valid' : 'Invalid');
        if (!isValid) {
            console.log('❌ Password verification failed');
            return res.status(400).json({ error_message: 'Invalid email or password' });
        }

        console.log('✅ Password verification successful');
        
        // 无论用户是否已有session_token，都生成新的session_token
        // 这样可以确保logout后重新login会得到新的token
        const sessionToken = require('crypto').randomBytes(32).toString('hex');
        console.log('🔑 Generated new session token:', sessionToken);
        
        // 更新用户的 session token
        console.log('💾 Saving new session token to database');
        const changes = await userModel.setSessionToken(user.user_id, sessionToken);
        
        if (changes === 0) {
            console.error('❌ Failed to save session token: no rows affected');
            return res.status(500).json({ error_message: 'Failed to save session token' });
        }
        
        console.log('✅ New session token saved successfully');
        
        return res.status(200).json({ 
            user_id: user.user_id, 
            session_token: sessionToken,
            first_name: user.first_name
        });
        
    } catch (err) {
        console.error('💥 Login error:', err);
        return res.status(500).json({ error_message: 'Internal server error' });
    }
};

// POST /logout - Logout user
const logout = async (req, res) => {
    console.log('🚪 POST /logout invoked');
    
    try {
        const token = req.header('X-Authorization');
        console.log('🔑 Logout token:', token);
        
        if (!token) {
            console.log('❌ No token provided');
            return res.sendStatus(401);
        }

        const user = await userModel.findUserByToken(token);
        if (!user) {
            console.log('❌ User not found for token');
            return res.sendStatus(401);
        }

        console.log('✅ User found, clearing session token');
        await userModel.clearSessionTokenByToken(token);
        
        console.log('✅ Logout successful');
        return res.sendStatus(200);
    } catch (err) {
        console.error('💥 Logout error:', err);
        return res.sendStatus(500);
    }
};

module.exports = {
    create_account,  
    login,                    
    logout                  
};