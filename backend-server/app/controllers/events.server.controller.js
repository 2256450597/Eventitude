const db = require('../../database.js');
const { 
    createEvent, 
    getEventById, 
    getEventDetails, 
    updateEvent, 
    archiveEvent, 
    searchEvents,
    isUserRegistered, 
    registerForEvent,
    unregisterFromEvent
} = require('../models/events.model');
const { checkEventProfanity } = require('../middleware/profanityFilter');

// 验证事件ID的辅助函数
function validateEventId(eventId) {
    if (!eventId || isNaN(parseInt(eventId)) || parseInt(eventId) <= 0) {
        return 'Event ID must be a positive integer';
    }
    return null;
}
const { findUserByToken } = require('../models/user.model.js');

function validateAddEvent(data) {
    console.log('🔍 Validating event data:', JSON.stringify(data, null, 2));
    
    // 1. 检查额外字段
    const allowedFields = ['name', 'description', 'location', 'start', 'close_registration', 'max_attendees', 'categories'];
    const extraFields = Object.keys(data).filter(key => !allowedFields.includes(key));
    
    if (extraFields.length > 0) {
        return `Extra fields not allowed: ${extraFields.join(', ')}`;
    }
    
    const { name, description, location, start, close_registration, max_attendees, categories } = data;
    
    // 2. 验证categories参数（如果提供）
    if (categories !== undefined) {
        if (!Array.isArray(categories)) {
            return 'Categories must be an array';
        }
        if (categories.length > 0 && categories.some(id => isNaN(parseInt(id)) || parseInt(id) <= 0)) {
            return 'Category IDs must be positive integers';
        }
    }
    
    // 2. 检查必填字段
    if (!name || !description || !location || !start || !close_registration || !max_attendees) {
        return 'All fields are required: name, description, location, start, close_registration, max_attendees';
    }
    
    // 3. 检查字段类型和值
    if (typeof name !== 'string' || !name.trim()) {
        return 'Name must be a non-empty string';
    }
    if (typeof description !== 'string' || !description.trim()) {
        return 'Description must be a non-empty string';
    }
    if (typeof location !== 'string' || !location.trim()) {
        return 'Location must be a non-empty string';
    }
    
    // 4. 验证数字字段
    const startTime = parseInt(start);
    const closeTime = parseInt(close_registration);
    const maxAttendees = parseInt(max_attendees);
    
    console.log('⏱️ Time validation - Now:', Date.now(), 'Start time:', startTime, 'Close time:', closeTime);
    
    // 使用毫秒级时间戳进行验证
    const now = Date.now();
    
    if (isNaN(startTime) || startTime < now) {
        return 'Start time must be a valid timestamp in the future';
    }
    if (isNaN(closeTime) || closeTime <= 0) {
        return 'Close registration must be a positive integer';
    }
    if (isNaN(maxAttendees) || maxAttendees < 1) {
        return 'Max attendees must be at least 1';
    }
    
    // 5. 验证时间逻辑
    if (closeTime >= startTime) {
        return 'Close registration must be before start time';
    }
    
    return null;
}

function validateUpdateEvent(data) {
    // 1. 检查额外字段（关键修复）
    const allowedFields = ['name', 'description', 'location', 'start', 'close_registration', 'max_attendees', 'categories'];
    const extraFields = Object.keys(data).filter(key => !allowedFields.includes(key));
    
    if (extraFields.length > 0) {
        return `Extra fields not allowed: ${extraFields.join(', ')}`;
    }
    
    const { name, description, location, start, close_registration, max_attendees, categories } = data;
    
    // 2. 验证categories参数（如果提供）
    if (categories !== undefined) {
        if (!Array.isArray(categories)) {
            return 'Categories must be an array';
        }
        if (categories.length > 0 && categories.some(id => isNaN(parseInt(id)) || parseInt(id) <= 0)) {
            return 'Category IDs must be positive integers';
        }
    }
    
    // 1. 检查是否有提供任何字段
    const hasFields = name !== undefined || description !== undefined || location !== undefined || 
                     start !== undefined || close_registration !== undefined || max_attendees !== undefined;
    
    if (!hasFields) {
        return 'At least one field must be provided for update';
    }
    
    // 2. 验证提供的字段
    if (name !== undefined && (typeof name !== 'string' || !name.trim())) {
        return 'Name must be a non-empty string';
    }
    if (description !== undefined && (typeof description !== 'string' || !description.trim())) {
        return 'Description must be a non-empty string';
    }
    if (location !== undefined && (typeof location !== 'string' || !location.trim())) {
        return 'Location must be a non-empty string';
    }
    
    // 3. 使用毫秒级时间戳进行验证
    const now = Date.now();
    
    if (start !== undefined) {
        const startTime = parseInt(start);
        if (isNaN(startTime) || startTime < now) {
            return 'Start time must be a valid timestamp in the future';
        }
    }
    
    if (close_registration !== undefined) {
        const closeTime = parseInt(close_registration);
        if (isNaN(closeTime) || closeTime <= 0) {
            return 'Close registration must be a positive integer';
        }
    }
    
    if (max_attendees !== undefined) {
        const maxAttendees = parseInt(max_attendees);
        if (isNaN(maxAttendees) || maxAttendees < 1) {
            return 'Max attendees must be at least 1';
        }
    }
    
    // 4. 验证时间逻辑（如果同时提供了两个时间字段）
    if (start !== undefined && close_registration !== undefined) {
        const startTime = parseInt(start);
        const closeTime = parseInt(close_registration);
        if (closeTime >= startTime) {
            return 'Close registration must be before start time';
        }
    }
    
    return null;
}

function validateSearchParams(query) {
    const { limit, offset, status, q, category } = query;
    
    // 验证 limit
    if (limit !== undefined) {
        const limitNum = parseInt(limit);
        if (isNaN(limitNum) || limitNum < 1 || limitNum > 100) {
            return 'Limit must be between 1 and 100';
        }
    }
    
    // 验证 offset
    if (offset !== undefined) {
        const offsetNum = parseInt(offset);
        if (isNaN(offsetNum) || offsetNum < 0) {
            return 'Offset must be greater than or equal to 0';
        }
    }
    
    // 验证 status
    if (status !== undefined) {
        const validStatuses = ['MY_EVENTS', 'ATTENDING', 'OPEN', 'ARCHIVE'];
        if (!validStatuses.includes(status.toUpperCase())) {
            return 'Status must be one of: MY_EVENTS, ATTENDING, OPEN, ARCHIVE';
        }
    }
    
    // 验证 category
    if (category !== undefined) {
        // category可以是单个ID或逗号分隔的多个ID
        const categoryIds = category.split(',').map(id => parseInt(id.trim()));
        if (categoryIds.some(id => isNaN(id) || id <= 0)) {
            return 'Category must be a positive integer or comma-separated positive integers';
        }
    }
    
    return null;
}

// Helper function to get event registration count
function getEventRegistrationCount(eventId, callback) {
    const sql = 'SELECT COUNT(*) as count FROM attendees WHERE event_id = ?';
    db.get(sql, [eventId], (err, row) => {
        if (err) {
            return callback(err);
        }
        callback(null, row ? row.count : 0);
    });
}

// POST /events - Create a new event
const create = (req, res) => {
    console.log('📝 POST /events invoked');
    console.log('📥 Request body:', JSON.stringify(req.body, null, 2));
    console.log('🕐 Current server time:', Date.now());
    
    const validationError = validateAddEvent(req.body);
    if (validationError) {
        console.log('❌ Validation error:', validationError);
        return res.status(400).json({ error_message: validationError });
    }
    
    if (!req.user || !req.user.user_id) {
        console.log('❌ User not authenticated');
        return res.status(401).json({ error_message: 'User not authenticated' });
    }
    
    const user_id = req.user.user_id;
    console.log('👤 Creating event for user:', user_id);
    
    const eventData = {
        ...req.body,
        creator_id: user_id
    };
    
    // 处理categories字段，如果提供了该字段，将其转换为整数数组
    if (eventData.hasOwnProperty('categories') && eventData.categories !== undefined) {
        if (eventData.categories.length > 0) {
            eventData.categories = eventData.categories.map(id => parseInt(id));
        }
    }
    
    createEvent(eventData, (err, newEventId) => {
        if (err) {
            console.error('💥 Error creating event:', err.message, err.stack);
            return res.status(500).json({ error_message: 'Failed to create event in database' });
        }
        
        console.log('✅ Event created with ID:', newEventId);
        
        // 自动为创建者注册事件
        registerForEvent(newEventId, user_id, (err) => {
            if (err) {
                console.error('💥 Error registering creator for event:', err.message, err.stack);
                // 即使注册失败，也继续返回事件详情
            } else {
                console.log('✅ Creator automatically registered for event');
            }
            
            // 获取事件详情
            getEventDetails(newEventId, true, user_id, (err, newEvent) => {
                if (err) {
                    console.error('💥 Error fetching new event:', err.message, err.stack);
                    return res.status(500).json({ error_message: 'Failed to fetch event details' });
                }
                
                console.log('✅ Event details fetched successfully');
                return res.status(201).json(newEvent);
            });
        });
    });
};

// GET /event/:event_id - Get event details
const getOne = async (req, res) => {
    console.log('🔍 GET /event/:event_id invoked');
    
    const validationError = validateEventId(req.params.event_id);
    if (validationError) {
        console.log('❌ Event ID validation error:', validationError);
        return res.status(400).json({ error_message: validationError });
    }

    const event_id = parseInt(req.params.event_id);
    console.log('🔍 Fetching event with ID:', event_id);

    let includeAttendees = false;
    const authHeader = req.headers['x-authorization'];
    let currentUser = null;

    // 尝试解析 token，确定当前登录用户
    if (authHeader) {
        try {
            const user = await findUserByToken(authHeader);
            if (user) {
                req.user = user;
                currentUser = user;
                console.log('👤 Current user:', user.user_id);
            }
        } catch (err) {
            console.error('⚠️ Authentication error:', err.message);
        }
    }

    // 首先获取事件详情（不含参会者）
    const currentUserId = currentUser ? currentUser.user_id : null;
    getEventDetails(event_id, false, currentUserId, (err, event) => {
        if (err) {
            console.error('💥 Error fetching event:', err.message, err.stack);
            return res.status(500).json({ error_message: 'Failed to fetch event details' });
        }

        if (!event) {
            console.log('❌ Event not found:', event_id);
            return res.status(404).json({ error_message: 'Event not found' });
        }

        console.log('✅ Event found:', event.name);

        // 判断是否当前用户为创建者
        if (currentUser && event.creator) {
            // 修复：检查多种可能的ID字段名匹配方式
            includeAttendees = (
                currentUser.user_id === event.creator.creator_id || 
                currentUser.user_id === event.creator.user_id ||
                currentUser.user_id === event.creator.id
            );
            if (includeAttendees) {
                console.log('👑 User is event creator, including attendees');
            }
        }

        // 若当前用户为创建者，再次获取完整详情（含 attendees）
        if (includeAttendees) {
            return getEventDetails(event_id, true, currentUserId, (err2, fullEvent) => {
                if (err2) {
                    console.error('💥 Error fetching attendees:', err2.message, err2.stack);
                    return res.status(500).json({ error_message: 'Failed to fetch attendees' });
                }

                // 问题列表已按问题ID降序排列，无需额外排序

                console.log('✅ Full event details with attendees fetched');
                return res.status(200).json(fullEvent);
            });
        }

        // 非创建者：删除 attendees 字段以确保安全
        delete event.attendees;

        // 检查当前用户是否已注册该事件
        if (currentUser) {
            isUserRegistered(event_id, currentUser.user_id, (err, isRegistered) => {
                if (err) {
                    console.error('⚠️ Error checking registration status:', err.message);
                    // 即使检查失败，也继续返回事件详情
                } else {
                    event.is_registered = isRegistered;
                    console.log('✅ User registration status:', isRegistered);
                }

                // 问题列表已按问题ID降序排列，无需额外排序

                console.log('✅ Event details fetched (without attendees)');
                return res.status(200).json(event);
            });
        } else {
            // 未登录用户，设置 is_registered 为 false
            // 问题列表已按问题ID降序排列，无需额外排序
            event.is_registered = false;

            console.log('✅ Event details fetched (without attendees)');
            return res.status(200).json(event);
        }
    });
};

// POST /event/:event_id - Register for an event
const register = (req, res) => {
    console.log('📝 POST /event/:event_id (register) invoked');
    
    const validationError = validateEventId(req.params.event_id);
    if (validationError) {
        console.log('❌ Event ID validation error:', validationError);
        return res.status(400).json({ error_message: validationError });
    }
    
    const event_id = parseInt(req.params.event_id);
    console.log('🔍 Registering for event:', event_id);
    
    if (!req.user || !req.user.user_id) {
        console.log('❌ User not authenticated');
        return res.status(401).json({ error_message: 'User not authenticated' });
    }
    
    const user_id = req.user.user_id;
    console.log('👤 Registering user:', user_id);
    
    // Get event details
    getEventDetails(event_id, (err, event) => {
        if (err) {
            console.error('💥 Error fetching event:', err.message, err.stack);
            return res.status(500).json({ error_message: 'Failed to fetch event details' });
        }
        
        if (!event) {
            console.log('❌ Event not found:', event_id);
            return res.status(404).json({ error_message: 'Event not found' });
        }
        
        console.log('✅ Event found:', event.name);
        
        // Check if event is archived
        if (event.close_registration === -1) {
            console.log('❌ Event is archived');
            return res.status(403).json({ error_message: 'Registration is closed' });
        }
        
        // Check if registration is closed
        const now = Math.floor(Date.now() / 1000);
        if (now > event.close_registration) {
            console.log('❌ Registration is closed');
            return res.status(403).json({ error_message: 'Registration is closed' });
        }
        
        // 检查用户是否是创建者 - 创建者可以注册自己创建的事件
        // 但需要检查是否已经注册
        if (event.creator && event.creator.creator_id === user_id) {
            console.log('👑 User is event creator, checking if already registered');
            // 创建者可以注册，但需要检查是否已经注册
            isUserRegistered(event_id, user_id, (err, alreadyRegistered) => {
                if (err) {
                    console.error('💥 Error checking registration:', err.message, err.stack);
                    return res.status(500).json({ error_message: 'Failed to check registration status' });
                }
                
                if (alreadyRegistered) {
                    console.log('❌ Creator already registered');
                    return res.status(403).json({ error_message: 'You are already registered' });
                }
                
                console.log('✅ Creator not registered, proceeding with registration...');
                // 继续注册流程 - 直接调用registerForEvent函数
                registerForEvent(event_id, user_id, (err) => {
                    if (err) {
                        console.error('💥 Error registering creator for event:', err.message, err.stack);
                        return res.status(500).json({ error_message: 'Failed to register for event' });
                    }
                    
                    console.log('✅ Creator registered successfully');
                    return res.status(200).json({ message: 'Successfully registered for event' });
                });
            });
            return;
        }
        
        // Check if user is already registered
        isUserRegistered(event_id, user_id, (err, alreadyRegistered) => {
            if (err) {
                console.error('💥 Error checking registration:', err.message, err.stack);
                return res.status(500).json({ error_message: 'Failed to check registration status' });
            }
            
            if (alreadyRegistered) {
                console.log('❌ User already registered');
                return res.status(403).json({ error_message: 'You are already registered' });
            }
            
            console.log('✅ User not registered, checking capacity...');
            
            // 修复容量检查逻辑
            // 确保max_attendees是有效的正数
            if (event.max_attendees && event.max_attendees > 0) {
                getEventRegistrationCount(event_id, (err, currentAttendees) => {
                    if (err) {
                        console.error('💥 Error counting attendees:', err.message, err.stack);
                        return res.status(500).json({ error_message: 'Failed to check event capacity' });
                    }
                    
                    console.log(`📊 Current attendees: ${currentAttendees}, Max attendees: ${event.max_attendees}`);
                    
                    // 检查是否达到容量
                    if (currentAttendees >= event.max_attendees) {
                        console.log('❌ Event is at capacity');
                        return res.status(403).json({ error_message: 'Event is at capacity' });
                    }
                    
                    // Register user for event
                    registerForEvent(event_id, user_id, (err) => {
                        if (err) {
                            console.error('💥 Error registering for event:', err.message, err.stack);
                            return res.status(500).json({ error_message: 'Failed to register for event' });
                        }
                        
                        console.log('✅ User registered successfully');
                        return res.status(200).json({ message: 'Successfully registered for event' });
                    });
                });
            } else {
                // Register user for event
                registerForEvent(event_id, user_id, (err) => {
                    if (err) {
                        console.error('💥 Error registering for event:', err.message, err.stack);
                        return res.status(500).json({ error_message: 'Failed to register for event' });
                    }
                    
                    console.log('✅ User registered successfully (no capacity limit)');
                    return res.status(200).json({ message: 'Successfully registered for event' });
                });
            }
        });
    });
};

// DELETE /event/:event_id/register - Unregister from an event
const unregister = (req, res) => {
    console.log('📝 DELETE /event/:event_id/register (unregister) invoked');
    
    const validationError = validateEventId(req.params.event_id);
    if (validationError) {
        console.log('❌ Event ID validation error:', validationError);
        return res.status(400).json({ error_message: validationError });
    }
    
    const event_id = parseInt(req.params.event_id);
    console.log('🔍 Unregistering from event:', event_id);
    
    if (!req.user || !req.user.user_id) {
        console.log('❌ User not authenticated');
        return res.status(401).json({ error_message: 'User not authenticated' });
    }
    
    const user_id = req.user.user_id;
    console.log('👤 Unregistering user:', user_id);
    
    // Get event details
    getEventDetails(event_id, (err, event) => {
        if (err) {
            console.error('💥 Error fetching event:', err.message, err.stack);
            return res.status(500).json({ error_message: 'Failed to fetch event details' });
        }
        
        if (!event) {
            console.log('❌ Event not found:', event_id);
            return res.status(404).json({ error_message: 'Event not found' });
        }
        
        console.log('✅ Event found:', event.name);
        
        // Check if event is archived
        if (event.close_registration === -1) {
            console.log('❌ Event is archived');
            return res.status(403).json({ error_message: 'Registration is closed' });
        }
        
        // Check if registration is closed
        const now = Math.floor(Date.now() / 1000);
        if (now > event.close_registration) {
            console.log('❌ Registration is closed');
            return res.status(403).json({ error_message: 'Registration is closed' });
        }
        
        // Check if user is the creator (creators can unregister)
        if (event.creator && event.creator.creator_id === user_id) {
            console.log('👑 Event creator is unregistering');
        }
        
        // Check if user is registered
        isUserRegistered(event_id, user_id, (err, isRegistered) => {
            if (err) {
                console.error('💥 Error checking registration:', err.message, err.stack);
                return res.status(500).json({ error_message: 'Failed to check registration status' });
            }
            
            if (!isRegistered) {
                console.log('❌ User is not registered');
                return res.status(403).json({ error_message: 'You are not registered for this event' });
            }
            
            console.log('✅ User is registered, proceeding with unregistration...');
            
            // Unregister user from event
            unregisterFromEvent(event_id, user_id, (err) => {
                if (err) {
                    console.error('💥 Error unregistering from event:', err.message, err.stack);
                    return res.status(500).json({ error_message: 'Failed to unregister from event' });
                }
                
                console.log('✅ User unregistered successfully');
                return res.status(200).json({ message: 'Successfully unregistered from event' });
            });
        });
    });
};

// PATCH /event/:event_id - Update an event
const update = (req, res) => {
    console.log('🔧 PATCH /event/:event_id invoked');
    
    const paramError = validateEventId(req.params.event_id);
    if (paramError) {
        console.log('❌ Event ID validation error:', paramError);
        return res.status(400).json({ error_message: paramError });
    }
    
    const bodyError = validateUpdateEvent(req.body);
    if (bodyError) {
        console.log('❌ Update data validation error:', bodyError);
        return res.status(400).json({ error_message: bodyError });
    }
    
    const event_id = parseInt(req.params.event_id);
    console.log('🔧 Updating event:', event_id);
    
    if (!req.user || !req.user.user_id) {
        console.log('❌ User not authenticated');
        return res.status(401).json({ error_message: 'User not authenticated' });
    }
    
    const user_id = req.user.user_id;
    console.log('👤 Updating user:', user_id);
    
    getEventDetails(event_id, (err, event) => {
        if (err) {
            console.error('💥 Error fetching event:', err.message, err.stack);
            return res.status(500).json({ error_message: 'Failed to fetch event details' });
        }
        
        if (!event) {
            console.log('❌ Event not found:', event_id);
            return res.status(404).json({ error_message: 'Event not found' });
        }
        
        if (event.creator.creator_id !== user_id) {
            console.log('❌ User is not event creator');
            return res.status(403).json({ error_message: 'Permission denied. You are not the creator of this event.' });
        }
        
        const updateData = { ...req.body };
        
        // 只有当字段明确提供时才进行更新和转换
        if (updateData.hasOwnProperty('start') && updateData.start !== undefined) {
            updateData.start = parseInt(updateData.start);
        }
        if (updateData.hasOwnProperty('close_registration') && updateData.close_registration !== undefined) {
            updateData.close_registration = parseInt(updateData.close_registration);
        }
        if (updateData.hasOwnProperty('max_attendees') && updateData.max_attendees !== undefined) {
            updateData.max_attendees = parseInt(updateData.max_attendees);
        }
        
        // 处理categories字段，如果提供了该字段，将其转换为整数数组
        if (updateData.hasOwnProperty('categories') && updateData.categories !== undefined) {
            if (updateData.categories.length > 0) {
                updateData.categories = updateData.categories.map(id => parseInt(id));
            }
        }
        
        console.log('🔧 Update data:', updateData);
        
        updateEvent(event_id, updateData, (err, updatedRows) => {
            if (err) {
                console.error('💥 Error updating event:', err.message, err.stack);
                return res.status(500).json({ error_message: 'Failed to update event in database' });
            }
            
            console.log('✅ Event updated, rows affected:', updatedRows);
            
            getEventDetails(event_id, (err, updatedEvent) => {
                if (err) {
                    console.error('💥 Error fetching updated event:', err.message, err.stack);
                    return res.status(500).json({ error_message: 'Failed to fetch updated event details' });
                }
                
                console.log('✅ Updated event details fetched');
                return res.status(200).json(updatedEvent);
            });
        });
    });
};

// DELETE /event/:event_id - Delete (archive) an event
const remove = (req, res) => {
    console.log('🗑️ DELETE /event/:event_id invoked');
    
    const validationError = validateEventId(req.params.event_id);
    if (validationError) {
        console.log('❌ Event ID validation error:', validationError);
        return res.status(400).json({ error_message: validationError });
    }
    
    const event_id = parseInt(req.params.event_id);
    console.log('🗑️ Archiving event:', event_id);
    
    if (!req.user || !req.user.user_id) {
        console.log('❌ User not authenticated');
        return res.status(401).json({ error_message: 'User not authenticated' });
    }
    
    const user_id = req.user.user_id;
    console.log('👤 Archiving user:', user_id);
    
    // 获取事件详情
    getEventDetails(event_id, (err, event) => {
        if (err) {
            console.error('💥 Error fetching event:', err.message, err.stack);
            return res.status(500).json({ error_message: 'Failed to fetch event details' });
        }
        
        if (!event) {
            console.log('❌ Event not found:', event_id);
            return res.status(404).json({ error_message: 'Event not found' });
        }
        
        // 添加详细的权限检查日志
        console.log('Event creator ID:', event.creator ? event.creator.creator_id : 'undefined');
        console.log('Current user ID:', user_id);
        
        if (event.creator && event.creator.creator_id !== user_id) {
            console.log('❌ User is not event creator, permission denied');
            return res.status(403).json({ error_message: 'Permission denied. You are not the creator of this event.' });
        }
        
        // 归档事件
        archiveEvent(event_id, (err, archivedRows) => {
            if (err) {
                console.error('💥 Error archiving event:', err.message, err.stack);
                return res.status(500).json({ error_message: 'Failed to archive event in database' });
            }
            
            console.log('✅ Event archived successfully, rows affected:', archivedRows);
            
            // 即使事件已经被归档，也返回成功状态
            return res.status(200).json({ message: 'Event successfully archived' });
        });
    });
};

// GET /search - Search for events
const search = async (req, res) => {
    console.log('🔍 GET /search invoked');
    
    try {
        // Parse and validate query parameters
        const validationError = validateSearchParams(req.query);
        if (validationError) {
            console.log('❌ Search parameters validation error:', validationError);
            return res.status(400).json({ error_message: validationError });
        }
        
        const limit = parseInt(req.query.limit) || 20;
        const offset = parseInt(req.query.offset) || 0;
        const status = (req.query.status || '').toUpperCase();
        const q = req.query.q || '';
        
        // 处理分类参数
        let categoryIds = [];
        if (req.query.category) {
            // 处理单个类别ID或逗号分隔的多个类别ID
            if (typeof req.query.category === 'string') {
                if (req.query.category.includes(',')) {
                    categoryIds = req.query.category.split(',').map(id => parseInt(id.trim()));
                } else {
                    categoryIds = [parseInt(req.query.category.trim())];
                }
            }
        }
        
        console.log('🔍 Search parameters:', { limit, offset, status, q, categoryIds });
        
        // 手动从请求头获取并验证token
        const authHeader = req.headers['x-authorization'];
        let userId = null;
        
        if (authHeader) {
            try {
                const user = await findUserByToken(authHeader);
                if (user) {
                    userId = user.user_id;
                    console.log('👤 Authenticated user:', userId);
                }
            } catch (authError) {
                console.error('⚠️ Authentication error:', authError.message);
                // 无效token时不报错，只是不设置userId
            }
        }
        
        // Check for special statuses that require authentication
        if ((status === 'MY_EVENTS' || status === 'ATTENDING') && !userId) {
            console.log('❌ Authentication required for status:', status);
            return res.status(400).json({ error_message: 'Authentication required for this status' });
        }
        
        // Prepare search parameters
        const searchParams = {
            limit,
            offset,
            status,
            query: q,
            userId,
            categoryIds
        };
        
        console.log('🔍 Final search parameters:', searchParams);
        
        // Call model function to search events
        searchEvents(searchParams, (err, events) => {
            if (err) {
                console.error('💥 Search error:', err.message);
                // Handle specific errors
                if (err.message === 'Invalid status') {
                    return res.status(400).json({ error_message: 'Invalid status parameter' });
                }
                return res.status(500).json({ error_message: 'Failed to search events' });
            }
            
            console.log('✅ Search completed, found events:', events.length);
            return res.status(200).json(events);
        });
    } catch (error) {
        console.error('💥 Unexpected error in search controller:', error.message);
        return res.status(500).json({ error_message: 'Internal server error' });
    }
};

module.exports = {
    create,
    getOne,
    register,
    unregister,
    update,
    remove,
    search
};