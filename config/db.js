const { MongoClient } = require('mongodb');

// Connection URL
const url = 'mongodb://localhost:27017';
const dbName = 'TradeDB';

// Optimization: Connection Pool Settings
// maxPoolSize: 20 -> Allows 20 concurrent operations (adjust based on load)
// minPoolSize: 5  -> Keeps connections warm to avoid handshake latency
const client = new MongoClient(url, {
    maxPoolSize: 20,
    minPoolSize: 5,
    serverSelectionTimeoutMS: 5000 // Fail fast if DB is down
});

let db = null;

/**
 * Connects to MongoDB and handles connection events.
 * @returns {Promise<Db>} MongoDB Database Instance
 */
async function connectDB() {
    if (db) return db; // Return existing connection if valid

    try {
        await client.connect();
        console.log("✅ [DB] Connected to MongoDB (Native Driver)");

        db = client.db(dbName);

        // Graceful Shutdown: Close connection on app termination
        process.on('SIGINT', async () => {
            await client.close();
            console.log('🛑 [DB] Connection closed due to app termination');
            process.exit(0);
        });

        return db;
    } catch (err) {
        console.error("❌ [DB] Connection Failed:", err.message);
        process.exit(1); // Exit if DB is critical for startup
    }
}

/**
 * Returns the active database instance.
 * Throws error if called before initialization.
 */
function getDB() {
    if (!db) throw new Error("Database not initialized. Call connectDB() first.");
    return db;
}

module.exports = { connectDB, getDB };