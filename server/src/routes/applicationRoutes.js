const express = require('express');
const c = require('../controllers/applicationController');

const router = express.Router();

// NOTE: /stats must be declared before /:id so it is not parsed as an id.
router.get('/stats', c.stats);
router.route('/').get(c.list).post(c.create);
router.route('/:id').get(c.getOne).put(c.update).delete(c.remove);

module.exports = router;
