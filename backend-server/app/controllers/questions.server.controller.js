const questionsModel = require('../models/questions.model');

// 手动验证函数
function validateQuestionId(questionId) {
    if (!questionId || isNaN(parseInt(questionId)) || parseInt(questionId) <= 0) {
        return 'Question ID must be a positive integer';
    }
    return null;
}

function validateEventId(eventId) {
    if (!eventId || isNaN(parseInt(eventId)) || parseInt(eventId) <= 0) {
        return 'Event ID must be a positive integer';
    }
    return null;
}

function validateQuestionText(question) {
    if (!question || typeof question !== 'string') {
        return 'Question must be a string';
    }
    
    if (!question.trim()) {
        return 'Question cannot be empty';
    }
    
    if (question.length > 1000) {
        return 'Question cannot exceed 1000 characters';
    }
    
    return null;
}

function validateRequestBody(body, allowedFields) {
    // 检查额外字段
    const extraFields = Object.keys(body).filter(key => !allowedFields.includes(key));
    
    if (extraFields.length > 0) {
        return `Extra fields not allowed: ${extraFields.join(', ')}`;
    }
    
    return null;
}

// POST /event/:event_id/question - Ask a question
const ask = (req, res) => {
    console.log('❓ POST /event/:event_id/question invoked');
    
    // 检查用户是否已登录
    if (!req.user || !req.user.user_id) {
        console.log('❌ User not authenticated');
        return res.status(401).json({ error_message: 'User not authenticated' });
    }
    
    const user_id = req.user.user_id;
    
    // 验证事件ID
    const eventIdError = validateEventId(req.params.event_id);
    if (eventIdError) {
        console.log('❌ Event ID validation error:', eventIdError);
        return res.status(400).json({ error_message: eventIdError });
    }
    
    const event_id = parseInt(req.params.event_id);
    console.log('👤 User:', user_id, 'asking question for event:', event_id);
    
    // 验证请求体
    const bodyError = validateRequestBody(req.body, ['question']);
    if (bodyError) {
        console.log('❌ Request body validation error:', bodyError);
        return res.status(400).json({ error_message: bodyError });
    }
    
    // 验证问题文本
    const questionError = validateQuestionText(req.body.question);
    if (questionError) {
        console.log('❌ Question validation error:', questionError);
        return res.status(400).json({ error_message: questionError });
    }
    
    const { question } = req.body;
    console.log('📝 Question text:', question);
    
    // 检查用户是否是事件创建者（创建者不能提问）
    questionsModel.isEventCreator(event_id, user_id, (err, isCreator) => {
        if (err) {
            console.error('💥 Error checking if user is event creator:', err);
            return res.status(500).json({ error_message: 'Failed to ask question' });
        }
        
        if (isCreator) {
            console.log('❌ Event creator cannot ask questions');
            return res.status(403).json({ error_message: 'Event creators cannot ask questions' });
        }
        
        // 检查用户是否已注册参加事件
        questionsModel.isUserRegisteredForEvent(event_id, user_id, (err, isRegistered) => {
            if (err) {
                console.error('💥 Error checking if user is registered for event:', err);
                return res.status(500).json({ error_message: 'Failed to ask question' });
            }
            
            if (!isRegistered) {
                console.log('❌ User not registered for event');
                return res.status(403).json({ error_message: 'Only registered attendees can ask questions' });
            }
            
            console.log('✅ User is registered, creating question');
            
            // 创建问题
            questionsModel.askQuestion(event_id, user_id, question, (err, question_id) => {
                if (err) {
                    console.error('💥 Error creating question:', err);
                    return res.status(500).json({ error_message: 'Failed to ask question' });
                }
                
                console.log('✅ Question created with ID:', question_id);
                return res.status(201).json({ question_id });
            });
        });
    });
};

// DELETE /question/:question_id - Delete a question
const remove = (req, res) => {
    console.log('🗑️ DELETE /question/:question_id invoked');
    
    // 检查用户是否已登录
    if (!req.user || !req.user.user_id) {
        console.log('❌ User not authenticated');
        return res.status(401).json({ error_message: 'User not authenticated' });
    }
    
    const user_id = req.user.user_id;
    
    // 验证问题ID
    const questionIdError = validateQuestionId(req.params.question_id);
    if (questionIdError) {
        console.log('❌ Question ID validation error:', questionIdError);
        return res.status(400).json({ error_message: questionIdError });
    }
    
    const question_id = parseInt(req.params.question_id);
    console.log('👤 User:', user_id, 'deleting question:', question_id);
    
    // 获取问题信息
    questionsModel.getQuestionById(question_id, (err, question) => {
        if (err) {
            console.error('💥 Error getting question:', err);
            return res.status(500).json({ error_message: 'Failed to delete question' });
        }
        
        if (!question) {
            console.log('❌ Question not found:', question_id);
            return res.status(404).json({ error_message: 'Question not found' });
        }
        
        console.log('✅ Question found:', question.question);
        
        // 检查用户是否是问题作者
        questionsModel.isQuestionAuthor(question_id, user_id, (err, isAuthor) => {
            if (err) {
                console.error('💥 Error checking if user is question author:', err);
                return res.status(500).json({ error_message: 'Failed to delete question' });
            }
            
            const isEventCreator = question.event_creator_id === user_id;
            
            if (!isAuthor && !isEventCreator) {
                console.log('❌ User not authorized to delete question');
                return res.status(403).json({ error_message: 'Only the question author or event creator can delete questions' });
            }
            
            console.log('✅ User authorized, deleting question');
            
            // 删除问题
            questionsModel.deleteQuestion(question_id, (err, deleted) => {
                if (err) {
                    console.error('💥 Error deleting question:', err);
                    return res.status(500).json({ error_message: 'Failed to delete question' });
                }
                
                if (!deleted) {
                    console.log('❌ Question not found after authorization check');
                    return res.status(404).json({ error_message: 'Question not found' });
                }
                
                console.log('✅ Question deleted successfully');
                return res.status(200).json({ message: 'Question deleted successfully' });
            });
        });
    });
};

// POST /question/:question_id/vote - Upvote a question
const vote = (req, res) => {
    console.log('👍 POST /question/:question_id/vote invoked');
    
    // 检查用户是否已登录
    console.log('🔍 Checking user authentication:', req.user);
    if (!req.user || !req.user.user_id) {
        console.log('❌ User not authenticated');
        return res.status(401).json({ error_message: 'User not authenticated' });
    }
    
    const user_id = req.user.user_id;
    
    // 验证问题ID
    const questionIdError = validateQuestionId(req.params.question_id);
    if (questionIdError) {
        console.log('❌ Question ID validation error:', questionIdError);
        return res.status(400).json({ error_message: questionIdError });
    }
    
    const question_id = parseInt(req.params.question_id);
    console.log('👤 User:', user_id, 'upvoting question:', question_id);
    
    // 直接调用上票函数，让模型层处理所有逻辑
    questionsModel.upvoteQuestion(question_id, user_id, (err, success, reason) => {
        if (err) {
            console.error('💥 Error upvoting question:', err);
            return res.status(500).json({ error_message: 'Failed to upvote question' });
        }
        
        if (success) {
            console.log('✅ Upvote successful');
            return res.status(200).json({ message: 'Upvote successful' });
        } else if (reason === 'already_voted') {
            console.log('❌ User already voted for this question');
            return res.status(403).json({ error_message: 'You have already voted on this question. Each user can only vote once per question.' });
        } else if (reason === 'question_not_found') {
            console.log('❌ Question not found');
            return res.status(404).json({ error_message: 'Question not found' });
        } else {
            console.log('❌ Upvote failed for unknown reason');
            return res.status(400).json({ error_message: 'Upvote failed' });
        }
    });
};

// DELETE /question/:question_id/vote - Downvote a question
const unvote = (req, res) => {
    console.log('👎 DELETE /question/:question_id/vote invoked');
    
    // 检查用户是否已登录
    if (!req.user || !req.user.user_id) {
        console.log('❌ User not authenticated');
        return res.status(401).json({ error_message: 'User not authenticated' });
    }
    
    const user_id = req.user.user_id;
    
    // 验证问题ID
    const questionIdError = validateQuestionId(req.params.question_id);
    if (questionIdError) {
        console.log('❌ Question ID validation error:', questionIdError);
        return res.status(400).json({ error_message: questionIdError });
    }
    
    const question_id = parseInt(req.params.question_id);
    console.log('👤 User:', user_id, 'downvoting question:', question_id);
    
    // 直接调用下票函数，让模型层处理所有逻辑
    questionsModel.unvoteQuestion(question_id, user_id, (err, success, reason) => {
        if (err) {
            console.error('💥 Error downvoting question:', err);
            return res.status(500).json({ error_message: 'Failed to downvote question' });
        }
        
        if (success) {
            console.log('✅ Downvote successful');
            return res.status(200).json({ message: 'Downvote successful' });
        } else if (reason === 'already_voted') {
            console.log('❌ User already voted for this question');
            return res.status(403).json({ error_message: 'You have already voted on this question. Each user can only vote once per question.' });
        } else if (reason === 'question_not_found') {
            console.log('❌ Question not found');
            return res.status(404).json({ error_message: 'Question not found' });
        } else {
            console.log('❌ Downvote failed for unknown reason');
            return res.status(400).json({ error_message: 'Downvote failed' });
        }
    });
};

// 检查重复投票的辅助函数（已不再使用，但保留以防需要）
function checkDuplicateVote(req, res, question_id, user_id, callback) {
    questionsModel.hasUserVoted(question_id, user_id, (err, hasVoted) => {
        if (err) {
            console.error('💥 Error checking vote status:', err);
            return res.status(500).json({ error_message: 'Failed to check vote status' });
        }
        
        if (hasVoted) {
            console.log('❌ User already voted for this question');
            return res.status(403).json({ error_message: 'You have already voted for this question' });
        }
        
        callback();
    });
}

// Export functions for routes
module.exports = {
    ask,
    remove,
    vote,
    unvote
};