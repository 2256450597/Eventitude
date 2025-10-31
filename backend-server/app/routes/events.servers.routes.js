const events = require('../controllers/events.server.controller');
const auth = require('../middleware/auth');
const { checkEventProfanity } = require('../middleware/profanityFilter');

module.exports = function(app) {
    app.route('/events')
        .post(auth, checkEventProfanity, events.create);
    
    app.route('/search')
        .get(events.search);
    
    app.route('/event/:event_id')
        .get(events.getOne)
        .post(auth, events.register)
        .delete(auth, events.remove)
        .patch(auth, events.update);
    
    // 添加取消注册路由
    app.route('/event/:event_id/register')
        .delete(auth, events.unregister);
};