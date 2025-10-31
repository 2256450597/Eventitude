const badwordsList = require('badwords-list');

// 使用更合理的脏话库，避免误判拉丁词汇
const allProfanityWords = [...badwordsList.array];

// 添加自定义词汇（更严格的过滤）
const customProfanityWords = [
    'hate', 'stupid', 'idiot', 'moron', 'retard', // 侮辱性词汇
    'kill', 'murder', 'violence', // 暴力相关词汇
    'drugs', 'alcohol', 'weed', // 毒品相关词汇
];

// 合并词汇，去重
const combinedProfanityWords = [...new Set([...allProfanityWords, ...customProfanityWords])];

// 排除可能误判的词汇（如拉丁词汇）
const excludedWords = [
    'natoque', 'penatibus', 'parturient', 'montes', 'nascetur', 'ridiculus', 'mus',
    'duis', 'bibendum', 'morbi', 'quam', 'necd', 'dui', 'luctus', 'rutrum', 'nulla', 'tellus',
    'sagittis', 'nisl', 'nibh', 'fusce', 'lacus', 'purus', 'aliquet', 'feugiat', 'pretium', 'quis', 'lectus',
    'hac', 'habitasse', 'platea', 'dictumst', 'vestibulum', 'velit', 'pretium', 'iaculis', 'diam', 'erat', 'fermentum', 'justo', 'condimentum', 'neque', 'sapien', 'placerat', 'ante',
    'curabitur', 'gravida', 'nisi', 'nibh', 'augue', 'quam', 'sollicitudin', 'vitae', 'consectetuer', 'eget', 'lorem',
    'cum' // 排除拉丁语中的'cum'（英语中是不雅词汇，但拉丁语中是'和'的意思）
];

// 最终使用的脏话词汇列表（排除误判词汇）
const finalProfanityWords = combinedProfanityWords.filter(word => 
    !excludedWords.includes(word.toLowerCase())
);

// 检查文本是否包含脏话
function containsProfanity(text) {
    if (!text || typeof text !== 'string') {
        return false;
    }
    
    // 将文本转换为小写以便检查
    const lowerText = text.toLowerCase();
    
    // 将文本分割为单词（考虑标点符号和空格）
    const words = lowerText.split(/\s+|\b/).filter(word => word.length > 0);
    
    // 检查所有脏话词汇（精确匹配单词）
    for (const word of finalProfanityWords) {
        const lowerWord = word.toLowerCase();
        if (words.includes(lowerWord)) {
            return true;
        }
    }
    
    return false;
}

// 过滤文本中的脏话（用星号替换）
function filterProfanity(text) {
    if (!text || typeof text !== 'string') {
        return text;
    }
    
    // 使用单词边界进行精确匹配过滤
    let filteredText = text;
    
    // 过滤所有脏话词汇（精确匹配单词）
    for (const word of finalProfanityWords) {
        const regex = new RegExp(`\\b${word}\\b`, 'gi');
        filteredText = filteredText.replace(regex, '*'.repeat(word.length));
    }
    
    return filteredText;
}

// 中间件函数：检查事件数据中的脏话
function checkEventProfanity(req, res, next) {
    const { name, description, location } = req.body;
    
    const fieldsToCheck = [
        { field: 'name', value: name, label: '事件名称' },
        { field: 'description', value: description, label: '事件描述' },
        { field: 'location', value: location, label: '事件地点' }
    ];
    
    for (const { field, value, label } of fieldsToCheck) {
        if (value && containsProfanity(value)) {
            return res.status(400).json({
                error_message: `${label}包含不适当的内容，请修改后重试`
            });
        }
    }
    
    next();
}

// 中间件函数：检查问题数据中的脏话
function checkQuestionProfanity(req, res, next) {
    const { question } = req.body;
    
    if (question && containsProfanity(question)) {
        return res.status(400).json({
            error_message: 'Question contains inappropriate language. Please use polite language and try again.'
        });
    }
    
    next();
}

module.exports = {
    containsProfanity,
    filterProfanity,
    checkEventProfanity,
    checkQuestionProfanity
};