const db = require('../../database');

// 获取所有分类
function getAllCategories(callback) {
    const sql = 'SELECT category_id, name, description FROM categories ORDER BY name';
    db.all(sql, [], (err, categories) => {
        if (err) {
            console.error('Error getting all categories:', err);
            return callback(err);
        }
        callback(null, categories);
    });
}

// 通过ID获取分类
function getCategoryById(categoryId, callback) {
    const sql = 'SELECT category_id, name, description FROM categories WHERE category_id = ?';
    db.get(sql, [categoryId], (err, category) => {
        if (err) {
            console.error('Error getting category by ID:', err);
            return callback(err);
        }
        callback(null, category || null);
    });
}

// 批量获取分类
function getCategoriesByIds(categoryIds, callback) {
    if (!categoryIds || categoryIds.length === 0) {
        return callback(null, []);
    }
    
    const placeholders = categoryIds.map(() => '?').join(',');
    const sql = `SELECT category_id, name, description FROM categories WHERE category_id IN (${placeholders})`;
    
    db.all(sql, categoryIds, (err, categories) => {
        if (err) {
            console.error('Error getting categories by IDs:', err);
            return callback(err);
        }
        callback(null, categories);
    });
}

// 为事件添加分类
function addCategoriesToEvent(eventId, categoryIds, callback) {
    if (!categoryIds || categoryIds.length === 0) {
        return callback(null);
    }
    
    // 开始事务
    db.serialize(() => {
        db.run('BEGIN TRANSACTION', (err) => {
            if (err) {
                console.error('Error starting transaction:', err);
                return callback(err);
            }
            
            const stmt = db.prepare('INSERT INTO event_categories (event_id, category_id) VALUES (?, ?)');
            let errorOccurred = false;
            
            categoryIds.forEach((categoryId, index) => {
                stmt.run([eventId, categoryId], (err) => {
                    if (err) {
                        console.error(`Error adding category ${categoryId} to event ${eventId}:`, err);
                        errorOccurred = true;
                    }
                    
                    // 当处理完所有分类后
                    if (index === categoryIds.length - 1) {
                        stmt.finalize((err) => {
                            if (err && !errorOccurred) {
                                console.error('Error finalizing statement:', err);
                                errorOccurred = true;
                            }
                            
                            if (errorOccurred) {
                                db.run('ROLLBACK', () => {
                                    callback(new Error('Failed to add categories to event'));
                                });
                            } else {
                                db.run('COMMIT', (err) => {
                                    if (err) {
                                        console.error('Error committing transaction:', err);
                                        return callback(err);
                                    }
                                    callback(null);
                                });
                            }
                        });
                    }
                });
            });
        });
    });
}

// 移除事件的所有分类
function removeAllCategoriesFromEvent(eventId, callback) {
    const sql = 'DELETE FROM event_categories WHERE event_id = ?';
    db.run(sql, [eventId], function(err) {
        if (err) {
            console.error('Error removing categories from event:', err);
            return callback(err);
        }
        callback(null);
    });
}

// 获取事件的所有分类
function getEventCategories(eventId, callback) {
    const sql = `
        SELECT c.category_id, c.name, c.description 
        FROM categories c
        JOIN event_categories ec ON c.category_id = ec.category_id
        WHERE ec.event_id = ?
        ORDER BY c.name
    `;
    db.all(sql, [eventId], (err, categories) => {
        if (err) {
            console.error('Error getting event categories:', err);
            return callback(err);
        }
        callback(null, categories);
    });
}

module.exports = {
    getAllCategories,
    getCategoryById,
    getCategoriesByIds,
    addCategoriesToEvent,
    removeAllCategoriesFromEvent,
    getEventCategories
};