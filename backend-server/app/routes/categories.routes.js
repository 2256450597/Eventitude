const categoriesController = require('../controllers/categories.controller.js');

module.exports = function(app) {
    app.route('/categories')
        .get(categoriesController.getAllCategories);
    
    app.route('/categories/:category_id')
        .get(categoriesController.getCategoryById);
    
    app.route('/categories/batch')
        .post(categoriesController.getCategoriesByIds);
};