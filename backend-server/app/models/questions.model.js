const db = require('../../database');

// 创建问题
exports.askQuestion = (event_id, user_id, question_text, callback) => {
    const query = `
        INSERT INTO questions (event_id, asked_by, question, votes)
        VALUES (?, ?, ?, 0)
    `;
    db.run(query, [event_id, user_id, question_text], function(err) {
        if (err) return callback(err);
        callback(null, this.lastID);
    });
};

// 通过ID获取问题
exports.getQuestionById = (question_id, callback) => {
    const query = `
        SELECT q.*, e.creator_id as event_creator_id 
        FROM questions q
        JOIN events e ON q.event_id = e.event_id
        WHERE q.question_id = ?
    `;
    db.get(query, [question_id], (err, row) => {
        if (err) return callback(err);
        callback(null, row);
    });
};

// 删除问题
exports.deleteQuestion = (question_id, callback) => {
    const query = 'DELETE FROM questions WHERE question_id = ?';
    db.run(query, [question_id], function(err) {
        if (err) return callback(err);
        callback(null, this.changes > 0);
    });
};

// 检查用户是否是问题的作者
exports.isQuestionAuthor = (question_id, user_id, callback) => {
    const query = 'SELECT * FROM questions WHERE question_id = ? AND asked_by = ?';
    db.get(query, [question_id, user_id], (err, row) => {
        if (err) return callback(err);
        callback(null, !!row);
    });
};

// 检查用户是否是事件的创建者
exports.isEventCreator = (event_id, user_id, callback) => {
    const query = 'SELECT * FROM events WHERE event_id = ? AND creator_id = ?';
    db.get(query, [event_id, user_id], (err, row) => {
        if (err) return callback(err);
        callback(null, !!row);
    });
};

// 检查用户是否已注册参加事件
exports.isUserRegisteredForEvent = (event_id, user_id, callback) => {
    const query = 'SELECT * FROM attendees WHERE event_id = ? AND user_id = ?';
    db.get(query, [event_id, user_id], (err, row) => {
        if (err) return callback(err);
        callback(null, !!row);
    });
};

// 上票功能 - 简化版本
exports.upvoteQuestion = (question_id, user_id, callback) => {
    // 检查问题是否存在
    db.get('SELECT * FROM questions WHERE question_id = ?', [question_id], (err, question) => {
        if (err) return callback(err);
        if (!question) return callback(null, false, 'question_not_found');
        
        // 检查用户是否已经投过票
        db.get('SELECT * FROM votes WHERE question_id = ? AND voter_id = ?', [question_id, user_id], (err, vote) => {
            if (err) return callback(err);
            
            // 如果用户已经投过票，返回错误（根据规则，每个用户对每个问题只能投票一次）
            if (vote) {
                console.log('❌ User has already voted for this question');
                return callback(null, false, 'already_voted');
            }
            
            // 使用事务处理
            db.run('BEGIN TRANSACTION', function(err) {
                if (err) {
                    console.error('Error starting transaction:', err);
                    return callback(err);
                }
                
                // 插入投票记录
                db.run('INSERT INTO votes (question_id, voter_id) VALUES (?, ?)', [question_id, user_id], function(err) {
                    if (err) {
                        console.error('Error inserting vote:', err);
                        db.run('ROLLBACK');
                        return callback(err);
                    }
                    
                    // 增加票数
                    db.run('UPDATE questions SET votes = votes + 1 WHERE question_id = ?', [question_id], function(err) {
                        if (err) {
                            console.error('Error updating votes:', err);
                            db.run('ROLLBACK');
                            return callback(err);
                        }
                        
                        db.run('COMMIT', function(err) {
                            if (err) {
                                console.error('Error committing transaction:', err);
                                db.run('ROLLBACK');
                                return callback(err);
                            }
                            
                            console.log('✅ Upvote successful');
                            callback(null, true);
                        });
                    });
                });
            });
        });
    });
};

// 下票功能 - 简化版本
// 下票功能（DELETE请求） - 修正版本
exports.unvoteQuestion = (question_id, user_id, callback) => {
    // 检查问题是否存在
    db.get('SELECT * FROM questions WHERE question_id = ?', [question_id], (err, question) => {
        if (err) return callback(err);
        if (!question) return callback(null, false, 'question_not_found');
        
        // 检查用户是否已经投过票
        db.get('SELECT * FROM votes WHERE question_id = ? AND voter_id = ?', [question_id, user_id], (err, vote) => {
            if (err) return callback(err);
            
            // 如果用户已经投过票，返回错误（根据规则，每个用户对每个问题只能投票一次）
            if (vote) {
                console.log('❌ User has already voted for this question');
                return callback(null, false, 'already_voted');
            }
            
            // 使用事务处理
            db.run('BEGIN TRANSACTION', function(err) {
                if (err) {
                    console.error('Error starting transaction:', err);
                    return callback(err);
                }
                
                // 为下投票创建投票记录
                db.run('INSERT INTO votes (question_id, voter_id) VALUES (?, ?)', [question_id, user_id], function(err) {
                    if (err) {
                        console.error('Error inserting vote:', err);
                        db.run('ROLLBACK');
                        return callback(err);
                    }
                    
                    // 减少票数
                    db.run('UPDATE questions SET votes = votes - 1 WHERE question_id = ?', [question_id], function(err) {
                        if (err) {
                            console.error('Error updating votes:', err);
                            db.run('ROLLBACK');
                            return callback(err);
                        }
                        
                        db.run('COMMIT', function(err) {
                            if (err) {
                                console.error('Error committing transaction:', err);
                                db.run('ROLLBACK');
                                return callback(err);
                            }
                            
                            console.log('✅ Downvote successful');
                            callback(null, true);
                        });
                    });
                });
            });
        });
    });
};

// 检查用户是否对问题投过票
exports.hasUserVoted = (question_id, user_id, callback) => {
    const query = 'SELECT * FROM votes WHERE question_id = ? AND voter_id = ?';
    db.get(query, [question_id, user_id], (err, row) => {
        if (err) return callback(err);
        callback(null, !!row);
    });
};

// 重新计算问题的投票数（用于修复数据不一致问题）
exports.recalculateVotes = (question_id, callback) => {
    const sql = `
        UPDATE questions 
        SET votes = (SELECT COUNT(*) FROM votes WHERE question_id = ?)
        WHERE question_id = ?
    `;
    db.run(sql, [question_id, question_id], (err) => {
        if (err) return callback(err);
        callback(null);
    });
};

// 获取问题的详细信息，包括投票状态
exports.getQuestionWithVoteStatus = (question_id, user_id, callback) => {
    const query = `
        SELECT q.*, e.creator_id as event_creator_id, 
               CASE WHEN v.question_id IS NOT NULL THEN 1 ELSE 0 END as has_voted
        FROM questions q
        JOIN events e ON q.event_id = e.event_id
        LEFT JOIN votes v ON q.question_id = v.question_id AND v.voter_id = ?
        WHERE q.question_id = ?
    `;
    db.get(query, [user_id, question_id], (err, row) => {
        if (err) return callback(err);
        callback(null, row);
    });
};