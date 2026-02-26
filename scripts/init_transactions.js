async function initTransactions(db) {
    console.log("⚙️  Initializing 'Transactions'...");

    const collections = await db.listCollections({ name: 'Transactions' }).toArray();
    if (collections.length === 0) await db.createCollection('Transactions');

    // Wildcard Index: Support querying on ANY field efficiently
    // This is crucial for a Rule Engine where users pick random fields
    await db.collection('Transactions').createIndex({ "$**": 1 });

    // Optional: Standard index on commonly used ID field for extra speed
    await db.collection('Transactions').createIndex({ cntnb: 1 });

    console.log("   ✅ Transactions: Wildcard Index ($**) created");
}

module.exports = initTransactions;