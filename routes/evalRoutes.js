const express = require('express');
const router = express.Router();
const { getDB } = require('../config/db');
const buildNativeQuery = require('../utils/queryBuilder');

router.post('/', async (req, res, next) => {
    try {
        const { ruleId } = req.body;
        if (!ruleId) return res.status(400).json({ error: "Rule ID required" });

        const db = getDB();
        const rule = await db.collection('Rules').findOne({ ruleId });
        
        if (!rule) return res.status(404).json({ error: "Rule not found" });
        if (rule.status !== 'ACTIVE') return res.status(400).json({ error: `Rule is ${rule.status}. Must be ACTIVE.` });

        const query = await buildNativeQuery(rule.logic);
        const results = await db.collection('Transactions').find(query).limit(100).toArray();

        res.json({ ruleId, generatedQuery: query, matchCount: results.length, matches: results });
    } catch (e) { next(e); }
});

module.exports = router;