const questions = require('../controllers/questions.server.controller');
const authMiddleware = require('../middleware/auth');
const { checkQuestionProfanity } = require('../middleware/profanityFilter');

module.exports = function(app) {
    app.route('/event/:event_id/question')
        .post(authMiddleware, checkQuestionProfanity, questions.ask);
    
    app.route('/question/:question_id')
        .delete(authMiddleware, questions.remove);
    
    app.route('/question/:question_id/vote')
        .post(authMiddleware, questions.vote)
        .delete(authMiddleware, questions.unvote);
};