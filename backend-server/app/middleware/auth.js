const { findUserByToken } = require('../models/user.model');

const authMiddleware = async (req, res, next) => {
    try {
        const authHeader = req.headers['x-authorization'];
        console.log('🔍 Auth middleware invoked with header:', authHeader);
        
        if (!authHeader) {
            console.log('❌ No authorization header provided');
            return res.status(401).send('Unauthorized');
        }
        
        const user = await findUserByToken(authHeader);
        console.log('👤 User found by token:', user);
        
        if (!user) {
            console.log('❌ No user found for provided token');
            return res.status(401).send('Unauthorized');
        }
        
        req.user = user;
        console.log('✅ Authentication successful, user:', user.user_id);
        next();
    } catch (error) {
        console.error('💥 Auth middleware error:', error);
        return res.status(500).send('Internal Server Error');
    }
};

module.exports = authMiddleware;
