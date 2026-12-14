// All API routes are mounted under /api (Table 4.2).
// Add each module's router here as it is built in later sprints.
const { Router } = require('express');

const router = Router();

router.get('/health', (req, res) => res.json({ status: 'ok' }));
router.use('/auth', require('./auth.routes'));

router.use('/users', require('./user.routes'));
router.use('/categories', require('./category.routes'));
router.use('/students', require('./student.routes'));
router.use('/offences', require('./offence.routes'));

module.exports = router;
