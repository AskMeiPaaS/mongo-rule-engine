const express = require('express');
const router = express.Router();
const { getDB } = require('../config/db');

// GET IDs (For Dropdowns)
router.get('/ids', async (req, res, next) => {
    try {
        const rules = await getDB().collection('Rules').find({}).project({ ruleId: 1, _id: 0 }).toArray();
        res.json(rules.map(r => r.ruleId).sort());
    } catch (e) { next(e); }
});

// GET FIELDS (For Logic Builder)
router.get('/fields', async (req, res, next) => {
    try {
        const sample = await getDB().collection('Transactions').findOne({});
        const keys = sample ? Object.keys(sample).filter(k => k !== '_id') : [];
        res.json(keys.sort());
    } catch (e) { next(e); }
});

// GET DASHBOARD (List)
router.get('/', async (req, res, next) => {
    try {
        const rules = await getDB().collection('Rules').find({}).project({ logic: 0 }).sort({ "maker.date": -1 }).toArray();
        res.json(rules);
    } catch (e) { next(e); }
});

// GET SINGLE (Detail)
router.get('/:ruleId', async (req, res, next) => {
    try {
        const rule = await getDB().collection('Rules').findOne({ ruleId: req.params.ruleId });
        if (!rule) return res.status(404).json({ error: "Not found" });
        res.json(rule);
    } catch (e) { next(e); }
});

module.exports = router;