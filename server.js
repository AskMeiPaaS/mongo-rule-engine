const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const { connectDB } = require('./config/db');
const initData = require('./utils/initData');

const app = express();

connectDB().then(async (db) => {
    await initData(db);

    app.use(cors());
    app.use(bodyParser.json());

    app.use('/api/rules', require('./routes/rulesRoutes'));
    app.use('/api/workflow', require('./routes/workflowRoutes'));
    app.use('/api/evaluate', require('./routes/evalRoutes'));

    app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));

    app.use((err, req, res, next) => {
        console.error("🔥 Error:", err.message);
        res.status(500).json({ error: err.message });
    });

    app.listen(3000, () => console.log(`🚀 Server running on http://localhost:3000`));
});