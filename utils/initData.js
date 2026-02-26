const fs = require('fs');
const path = require('path');

async function dropIndexIfExists(collection, indexName) {
    try {
        if (await collection.indexExists(indexName)) {
            await collection.dropIndex(indexName);
            console.log(`      🗑️  Dropped old index: ${indexName}`);
        }
    } catch (e) { if (e.code !== 27) console.warn(e.message); }
}

async function initData(db) {
    console.log("⚙️  [Init] Verifying Indexes & Data...");
    try {
        // 1. RULES INDEXES
        const rulesCol = db.collection('Rules');
        await dropIndexIfExists(rulesCol, "ruleId_1"); // Cleanup old
        await rulesCol.createIndex({ ruleId: 1 }, { unique: true });
        await rulesCol.createIndex({ status: 1 });
        await rulesCol.createIndex({ "maker.date": -1 });

        // 2. TRANSACTIONS INDEXES
        const transCol = db.collection('Transactions');
        await dropIndexIfExists(transCol, "cntnb_1");
        await transCol.createIndex({ cntnb: 1 }, { unique: true });
        await transCol.createIndex({ "$**": 1 });

        // 3. OPERATORS INDEXES
        const opCol = db.collection('OperatorMappings');
        await dropIndexIfExists(opCol, "uiCondition_1");
        await opCol.createIndex({ uiCondition: 1 }, { unique: true });

        // 4. DATA SYNC
        const syncCollection = async (filename, colName, keyField, dateField) => {
            const filePath = path.join(__dirname, `../data/${filename}`);
            if (fs.existsSync(filePath)) {
                let data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
                if (dateField) {
                    data = data.map(d => { if(d[dateField]) d[dateField] = new Date(d[dateField]); return d; });
                }
                const ops = data.map(doc => ({
                    updateOne: { filter: { [keyField]: doc[keyField] }, update: { $set: doc }, upsert: true }
                }));
                if (ops.length > 0) await db.collection(colName).bulkWrite(ops);
            }
        };

        await syncCollection('operators.json', 'OperatorMappings', 'uiCondition');
        await syncCollection('rules.json', 'Rules', 'ruleId');
        await syncCollection('transactions.json', 'Transactions', 'cntnb', 'trndate');
        
        console.log("   ✅ [Init] Complete");
    } catch (e) { console.error("❌ [Init] Fatal:", e); process.exit(1); }
}

module.exports = initData;