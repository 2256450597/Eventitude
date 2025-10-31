const categoryModel = require('../models/categories.model.js');

// 获取所有分类
exports.getAllCategories = (req, res) => {
    categoryModel.getAllCategories((err, categories) => {
        if (err) {
            console.error('Error in getAllCategories controller:', err);
            return res.status(500).json({
                success: false,
                message: 'Error fetching categories'
            });
        }
        
        res.status(200).json({
            success: true,
            data: categories
        });
    });
};

// 通过ID获取分类
exports.getCategoryById = (req, res) => {
    const categoryId = req.params.category_id;
    
    if (!categoryId || isNaN(parseInt(categoryId))) {
        return res.status(400).json({
            success: false,
            message: 'Invalid category ID'
        });
    }
    
    categoryModel.getCategoryById(parseInt(categoryId), (err, category) => {
        if (err) {
            console.error('Error in getCategoryById controller:', err);
            return res.status(500).json({
                success: false,
                message: 'Error fetching category'
            });
        }
        
        if (!category) {
            return res.status(404).json({
                success: false,
                message: 'Category not found'
            });
        }
        
        res.status(200).json({
            success: true,
            data: category
        });
    });
};

// 批量获取分类
exports.getCategoriesByIds = (req, res) => {
    const categoryIds = req.body.category_ids;
    
    if (!Array.isArray(categoryIds) || categoryIds.length === 0) {
        return res.status(400).json({
            success: false,
            message: 'Invalid category IDs'
        });
    }
    
    // 验证所有ID都是有效的数字
    const validIds = categoryIds.filter(id => !isNaN(parseInt(id))).map(id => parseInt(id));
    
    if (validIds.length === 0) {
        return res.status(400).json({
            success: false,
            message: 'No valid category IDs provided'
        });
    }
    
    categoryModel.getCategoriesByIds(validIds, (err, categories) => {
        if (err) {
            console.error('Error in getCategoriesByIds controller:', err);
            return res.status(500).json({
                success: false,
                message: 'Error fetching categories'
            });
        }
        
        res.status(200).json({
            success: true,
            data: categories
        });
    });
};