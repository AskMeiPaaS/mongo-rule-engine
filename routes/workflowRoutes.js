const express = require('express');
const router = express.Router();
const { getDB } = require('../config/db');

router.post('/draft', async (req, res, next) => {
    try {
        const { ruleId, type, logic, user, comment } = req.body;
        const db = getDB();

        const existing = await db.collection('Rules').findOne({ ruleId });
        if (existing && existing.status === 'PENDING') return res.status(409).json({ error: "Rule is Locked (Pending Approval)" });

        // Save Snapshot of Old Logic for Diff
        let previous_logic = null;
        if (existing && existing.status === 'ACTIVE') previous_logic = existing.logic;

        const ruleDoc = {
            ruleId, type, logic, previous_logic,
            status: 'PENDING',
            maker: { user, date: new Date(), comment },
            checker: null
        };

        await db.collection('Rules').updateOne({ ruleId }, { $set: ruleDoc }, { upsert: true });
        res.json({ success: true, message: "Draft Submitted" });
    } catch (e) { next(e); }
});

router.post('/decision', async (req, res, next) => {
    try {
        const { ruleId, decision, user, comment } = req.body;
        const db = getDB();

        const rule = await db.collection('Rules').findOne({ ruleId });
        if (!rule) return res.status(404).json({ error: "Not found" });
        if (rule.status !== 'PENDING') return res.status(400).json({ error: "Not Pending" });
        if (rule.maker.user === user) return res.status(403).json({ error: "Maker cannot be Checker" });

        const newStatus = decision === 'APPROVE' ? 'ACTIVE' : 'REJECTED';
        await db.collection('Rules').updateOne({ ruleId }, { 
            $set: { status: newStatus, checker: { user, date: new Date(), comment } } 
        });

        res.json({ success: true, message: `Rule ${newStatus}` });
    } catch (e) { next(e); }
});

module.exports = router;