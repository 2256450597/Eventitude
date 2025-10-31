const db = require('../../database');
const categoryModel = require('./categories.model.js');

// Create a new event
function createEvent(eventData, callback) {
    const sql = `INSERT INTO events (name, description, location, start_date, close_registration, max_attendees, creator_id) 
                 VALUES (?, ?, ?, ?, ?, ?, ?)`;
    const params = [
        eventData.name,
        eventData.description,
        eventData.location,
        parseInt(eventData.start), // Convert to integer
        parseInt(eventData.close_registration), // Convert to integer
        parseInt(eventData.max_attendees), // Convert to integer
        eventData.creator_id
    ];
    
    db.run(sql, params, function(err) {
        if (err) {
            return callback(err);
        }
        
        const eventId = this.lastID;
        
        // If categories are provided, add them to the event
        if (eventData.categories && eventData.categories.length > 0) {
            categoryModel.addCategoriesToEvent(eventId, eventData.categories, (err) => {
                if (err) {
                    console.error('Error adding categories to event:', err);
                    // Still return success for event creation, just log the error
                }
                callback(null, eventId);
            });
        } else {
            callback(null, eventId);
        }
    });
}

// Find event by ID
function findEventById(eventId, callback) {
    const sql = `SELECT * FROM events WHERE event_id = ?`;
    db.get(sql, [eventId], (err, row) => {
        if (err) {
            return callback(err);
        }
        callback(null, row || null);
    });
}

// Get event details with optional attendees and user voting status
function getEventDetails(eventId, includeAttendees, userId, callback) {
    // Handle optional parameters
    if (typeof includeAttendees === 'function') {
        callback = includeAttendees;
        includeAttendees = false;
        userId = null;
    } else if (typeof userId === 'function') {
        callback = userId;
        userId = null;
    }
    
    let sql = `
        SELECT 
            e.*,
            e.start_date as start,
            u.user_id as creator_id,
            u.first_name as creator_first_name,
            u.last_name as creator_last_name,
            u.email as creator_email
        FROM events e
        LEFT JOIN users u ON e.creator_id = u.user_id
        WHERE e.event_id = ?
    `;
    
    db.get(sql, [eventId], (err, event) => {
        if (err) {
            return callback(err);
        }
        
        if (!event) {
            return callback(null, null);
        }
        
        // Format the creator info
        event.creator = {
            creator_id: event.creator_id,
            first_name: event.creator_first_name,
            last_name: event.creator_last_name,
            email: event.creator_email
        };
        
        // Remove the individual creator fields
        delete event.creator_id;
        delete event.creator_first_name;
        delete event.creator_last_name;
        delete event.creator_email;

        // 移除原始的start_date字段，只保留start字段
        delete event.start_date;
        
        // 首先获取参会人数（需要包含创建者）
        const countSql = 'SELECT COUNT(*) as count FROM attendees WHERE event_id = ?';
        db.get(countSql, [eventId], (err, countResult) => {
            if (err) {
                console.error('Error getting attendee count:', err);
                event.number_attending = 0;
            } else {
                event.number_attending = countResult.count || 0;
            }
            
            // 获取事件的分类信息
            categoryModel.getEventCategories(eventId, (err, categories) => {
                if (err) {
                    console.error('Error getting event categories:', err);
                    event.categories = [];
                } else {
                    event.categories = categories || [];
                }
                
                // 然后获取问题信息（对所有用户都需要）
                const questionsSql = `
                    SELECT 
                        q.question_id,
                        q.question,
                        q.votes,
                        u.user_id as asked_by_user_id,
                        u.first_name as asked_by_first_name,
                        CASE WHEN v.question_id IS NOT NULL THEN 1 ELSE 0 END as has_voted
                    FROM questions q
                    LEFT JOIN users u ON q.asked_by = u.user_id
                    LEFT JOIN votes v ON q.question_id = v.question_id AND v.voter_id = ?
                    WHERE q.event_id = ?
                    ORDER BY q.question_id DESC
                `;
                
                // 使用传入的用户ID（如果已登录）
                const currentUserId = userId || null;
                
                db.all(questionsSql, [currentUserId, eventId], (err, questions) => {
                    if (err) {
                        return callback(err);
                    }
                    
                    event.questions = questions.map(q => ({
                        question_id: q.question_id,
                        question: q.question,
                        votes: q.votes || 0,
                        has_voted: q.has_voted || false,
                        asked_by: {
                            user_id: q.asked_by_user_id,
                            first_name: q.asked_by_first_name
                        }
                    })) || [];
                    
                    // 只有认证用户才获取参会者详情列表
                    if (includeAttendees) {
                        const attendeesSql = `
                            SELECT u.user_id, u.first_name, u.last_name, u.email
                            FROM attendees a
                            JOIN users u ON a.user_id = u.user_id
                            WHERE a.event_id = ?
                        `;
                        
                        db.all(attendeesSql, [eventId], (err, attendees) => {
                            if (err) {
                                return callback(err);
                            }
                            
                            event.attendees = attendees || [];
                            callback(null, event);
                        });
                    } else {
                        // 未认证用户不包含attendees数组
                        callback(null, event);
                    }
                });
            });
        });
    });
}

// Update event
function updateEvent(eventId, updateData, callback) {
    const fields = [];
    const values = [];
    
    // 字段名映射，确保与数据库字段匹配
    const fieldMapping = {
        start: 'start_date'
    };
    
    // 保存分类信息，从updateData中移除
    const categories = updateData.categories;
    delete updateData.categories;
    
    // 首先检查事件是否存在
    findEventById(eventId, (err, event) => {
        if (err) {
            return callback(err);
        }
        
        if (!event) {
            return callback(null, 0); // 事件不存在，返回0行更新
        }
        
        // 构建更新字段和值
        Object.keys(updateData).forEach(key => {
            if (updateData[key] !== undefined) {
                const dbField = fieldMapping[key] || key;
                fields.push(`${dbField} = ?`);
                values.push(updateData[key]);
            }
        });
        
        db.serialize(() => {
            // 更新事件基本信息
            if (fields.length > 0) {
                values.push(eventId);
                const sql = `UPDATE events SET ${fields.join(', ')} WHERE event_id = ?`;
                
                db.run(sql, values, function(err) {
                    if (err) {
                        return callback(err);
                    }
                    
                    // 处理分类更新
                    updateCategories();
                });
            } else {
                // 没有基本信息需要更新，直接处理分类
                updateCategories();
            }
            
            function updateCategories() {
                // 如果提供了分类信息，更新分类
                if (categories !== undefined) {
                    // 先移除所有现有分类
                    categoryModel.removeAllCategoriesFromEvent(eventId, (err) => {
                        if (err) {
                            console.error('Error removing old categories:', err);
                            // 继续执行，不返回错误
                        }
                        
                        // 如果有新分类，添加它们
                        if (categories && categories.length > 0) {
                            categoryModel.addCategoriesToEvent(eventId, categories, (err) => {
                                if (err) {
                                    console.error('Error adding new categories:', err);
                                    // 仍然返回成功，只记录错误
                                }
                                callback(null, 1);
                            });
                        } else {
                            // 没有提供分类，只移除了现有分类
                            callback(null, 1);
                        }
                    });
                } else {
                    // 没有提供分类信息，不更新分类
                    callback(null, 1);
                }
            }
        });
    });
}

// Archive event (set close_registration to -1)
function archiveEvent(eventId, callback) {
    const sql = 'UPDATE events SET close_registration = -1 WHERE event_id = ?';
    db.run(sql, [eventId], function(err) {
        if (err) {
            return callback(err);
        }
        callback(null, this.changes);
    });
}

// Check if user is registered for event
function isUserRegistered(eventId, userId, callback) {
    const sql = 'SELECT * FROM attendees WHERE event_id = ? AND user_id = ?';
    db.get(sql, [eventId, userId], (err, row) => {
        if (err) {
            return callback(err);
        }
        callback(null, !!row);
    });
}

// Register user for event
function registerForEvent(eventId, userId, callback) {
    const sql = 'INSERT INTO attendees (event_id, user_id) VALUES (?, ?)';
    db.run(sql, [eventId, userId], function(err) {
        if (err) {
            return callback(err);
        }
        callback(null);
    });
}

// Unregister user from event
function unregisterFromEvent(eventId, userId, callback) {
    const sql = 'DELETE FROM attendees WHERE event_id = ? AND user_id = ?';
    db.run(sql, [eventId, userId], function(err) {
        if (err) {
            return callback(err);
        }
        callback(null);
    });
}

// Get event registration count
function getEventRegistrationCount(eventId) {
    return new Promise((resolve, reject) => {
        const sql = 'SELECT COUNT(*) as count FROM attendees WHERE event_id = ?';
        db.get(sql, [eventId], (err, row) => {
            if (err) {
                return reject(err);
            }
            resolve(row.count);
        });
    });
}

// Search events with filters and pagination
function searchEvents(params, callback) {
    // Default parameters
    const limit = params.limit || 20;
    const offset = params.offset || 0;
    const status = params.status || '';
    const query = params.query || '';
    const userId = params.userId || null;
    
    // Validate status
    const validStatuses = ['', 'OPEN', 'ARCHIVE', 'MY_EVENTS', 'ATTENDING'];
    if (!validStatuses.includes(status)) {
        return callback(new Error('Invalid status'));
    }
    
    try {
        // 特殊处理ATTENDING状态，使用更精确的查询
        if (status === 'ATTENDING' && userId) {
            // 使用参数中的limit和offset值，而不是硬编码
            const sql = `
                SELECT 
                    e.event_id,
                    e.name,
                    e.description,
                    e.location,
                    e.start_date as start,
                    e.close_registration,
                    e.max_attendees,
                    u.user_id as creator_id,
                    u.first_name as creator_first_name,
                    u.last_name as creator_last_name,
                    u.email as creator_email,
                    (SELECT COUNT(*) FROM attendees WHERE event_id = e.event_id) as number_attending
                FROM attendees a
                INNER JOIN events e ON a.event_id = e.event_id
                LEFT JOIN users u ON e.creator_id = u.user_id
                WHERE a.user_id = ? AND e.creator_id != ?
                ORDER BY e.start_date ASC
                LIMIT ? OFFSET ?
            `;
            
            db.all(sql, [userId, userId, limit, offset], (err, events) => {
                if (err) {
                    console.error('Search ATTENDING events error:', err);
                    return callback(err);
                }
                
                // 过滤掉已归档的事件
                const filteredEvents = events.filter(event => 
                    event.close_registration !== -1 && event.close_registration > Date.now()
                );
                
                const formattedEvents = filteredEvents.map(event => ({
                    event_id: event.event_id,
                    name: event.name,
                    description: event.description,
                    location: event.location,
                    start: event.start,
                    close_registration: event.close_registration,
                    max_attendees: event.max_attendees,
                    number_attending: event.number_attending || 0,
                    creator: {
                        creator_id: event.creator_id,
                        first_name: event.creator_first_name,
                        last_name: event.creator_last_name,
                        email: event.creator_email
                    }
                }));
                
                callback(null, formattedEvents);
            });
            return;
        }
        
        // 常规查询 - 如果有分类过滤，需要JOIN event_categories表
        let sql = `
            SELECT DISTINCT
                e.event_id,
                e.name,
                e.description,
                e.location,
                e.start_date as start,
                e.close_registration,
                e.max_attendees,
                u.user_id as creator_id,
                u.first_name as creator_first_name,
                u.last_name as creator_last_name,
                u.email as creator_email,
                (SELECT COUNT(*) FROM attendees WHERE event_id = e.event_id) as number_attending
            FROM events e
            LEFT JOIN users u ON e.creator_id = u.user_id
        `;
        
        const conditions = [];
        const sqlParams = [];
        
        // 如果有分类过滤，添加JOIN和条件
        if (params.categoryIds && params.categoryIds.length > 0) {
            sql += `
                JOIN event_categories ec ON e.event_id = ec.event_id
            `;
            const categoryPlaceholders = params.categoryIds.map(() => '?').join(',');
            conditions.push(`ec.category_id IN (${categoryPlaceholders})`);
            params.categoryIds.forEach(id => sqlParams.push(id));
        }
        
        // Add status condition
        if (status === 'OPEN') {
            conditions.push('e.close_registration > ? AND e.close_registration != -1');
            sqlParams.push(Date.now());
        } else if (status === 'ARCHIVE') {
            conditions.push('(e.close_registration < ? OR e.close_registration = -1)');
            sqlParams.push(Date.now());
        } else if (status === 'MY_EVENTS' && userId) {
            conditions.push('e.creator_id = ?');
            sqlParams.push(userId);
        }
        
        // Add search query condition
        if (query) {
            const searchTerm = query.toLowerCase();
            conditions.push('(LOWER(e.name) LIKE ? OR LOWER(e.description) LIKE ? OR LOWER(e.location) LIKE ?)');
            const searchPattern = `%${searchTerm}%`;
            sqlParams.push(searchPattern, searchPattern, searchPattern);
        }
        
        // Add WHERE clause if there are conditions
        if (conditions.length > 0) {
            sql += ' WHERE ' + conditions.join(' AND ');
        }
        
        // Order by and pagination
        sql += ' ORDER BY e.start_date ASC LIMIT ? OFFSET ?';
        sqlParams.push(limit, offset);
        
        db.all(sql, sqlParams, (err, events) => {
            if (err) {
                console.error('Search events error:', err);
                return callback(err);
            }
            
            // Format the events
            const formattedEvents = events.map(event => ({
                event_id: event.event_id,
                name: event.name,
                description: event.description,
                location: event.location,
                start: event.start,
                close_registration: event.close_registration,
                max_attendees: event.max_attendees,
                number_attending: event.number_attending || 0,
                creator: {
                    creator_id: event.creator_id,
                    first_name: event.creator_first_name,
                    last_name: event.creator_last_name,
                    email: event.creator_email
                }
            }));
            
            callback(null, formattedEvents);
        });
    } catch (error) {
        console.error('Unexpected error in searchEvents:', error);
        callback(error);
    }
}

// Module exports
module.exports = {
    createEvent,
    findEventById,
    getEventDetails,
    updateEvent,
    archiveEvent,
    searchEvents,
    isUserRegistered,
    registerForEvent,
    unregisterFromEvent,
    getEventRegistrationCount
};
