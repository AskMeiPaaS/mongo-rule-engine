const { MongoClient } = require('mongodb');

async function initRules(db) {
    console.log("⚙️  Initializing 'Rules'...");

    // 1. Create Collection (Explicit creation is good practice)
    const collections = await db.listCollections({ name: 'Rules' }).toArray();
    if (collections.length === 0) await db.createCollection('Rules');

    // 2. Create Indexes
    // unique: true ensures we don't accidentally have duplicate rule IDs
    await db.collection('Rules').createIndex({ ruleId: 1 }, { unique: true });

    // Index on type ('PRODUCT' vs 'CHECK') for filtering
    await db.collection('Rules').createIndex({ type: 1 });

    console.log("   ✅ Rules: Indexes created (ruleId, type)");
}

module.exports = initRules;