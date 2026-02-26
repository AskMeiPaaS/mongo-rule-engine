## 1 🛡️ Business Rule Engine (MongoDB Native)
A high-performance, configuration-driven Rule Engine built with Node.js and the MongoDB Native Driver. This system allows business users to define complex logic dynamically, validates data against those rules using native MongoDB Aggregation pipelines, and enforces a strict Maker-Checker governance workflow for all rule changes.

## 2 🚀 Key Features⚡ Native Performance: 

Bypasses Mongoose overhead by using the MongoDB Node.js driver directly with optimized connection pooling.

#### 1 🧠 Dynamic Query Generation: 
Converts JSON-based business logic into MongoDB Native Aggregation syntax ($expr) in real-time.
#### 2 🛡️ Maker-Checker Governance: 
Enforces segregation of duties. Makers create drafts; Checkers review diffs and approve/reject.
#### 3 👁️ Audit & Diff View: 
Visual side-by-side comparison of "Old Logic" vs "New Logic" before approval.
#### 4 📂 GitOps Data Seeding: 
Automatically syncs Rules, Transactions, and Operator definitions from JSON files on startup.
#### 5 🔍 Optimized Indexing: 
Auto-creates Compound and Wildcard indexes ($**) for maximum query performance on dynamic fields.

## 3 🏗️ Architecture 
The system follows a layered architecture designed for separation of concerns and high throughput.
### 1. Data Flow
#### Input: 
User defines a rule in the UI (e.g., "Amount > 1000 AND Type = 'Bond'").
#### Translation: 
The QueryBuilder service fetches operator definitions (e.g., how to handle "Greater Than") from the DB and converts the rule into a MongoDB $expr object.
#### Execution: 
The engine runs db.collection.find({ $expr: ... }) directly against the data.Result: Matching documents are returned instantly.

### 2. Database Design
#### Rules Collection: 
Stores rule metadata, current logic, previous logic (for rollbacks/diffs), and workflow status (ACTIVE, PENDING, REJECTED).
#### Transactions Collection: 
The raw data being evaluated. Uses a Wildcard Index ($**) to allow rules on any field without schema migration.
#### OperatorMappings 
Collection: Stores the translation logic (UI "Equal To" $\to$ Mongo $eq), allowing new operators to be added without code changes.

### 3. Governance State Machine
State | # Description | # Executable?
--- | --- | --- 
PENDING | Draft created by Maker. Locked for editing. Awaiting Checker. |  ❌ No
ACTIVE |  Approved by Checker. Live in production.  | ✅ Yes
REJECTED | Denied by Checker. Sent back to Maker for changes. | ❌ No📂 

### 4. Project Structure
``` text
mongo-rule-engine
├── config/
│   └── db.js              # Native MongoDB Connection Pool & Event Handling
├── data/                  # GitOps Seed Data
│   ├── rules.json         # Initial Rules
│   ├── transactions.json  # Sample Data
│   └── operators.json     # Operator Definitions (Source of Truth)
├── routes/
│   ├── rulesRoutes.js     # READ API (Dashboards, Dropdowns)
│   ├── workflowRoutes.js  # WRITE API (Draft, Approve, Reject)
│   └── evalRoutes.js      # EXECUTE API (Run Rule Engine)
├── utils/
│   ├── initData.js        # Bootstrapper: Syncs JSON -> DB & Creates Indexes
│   └── queryBuilder.js    # Logic Engine: JSON -> MongoDB $expr converter
├── index.html             # Single Page Application (UI)
├── package.json           # Dependencies
└── server.js              # Application Entry Point
```

### 5. 🛠️ Installation & Setup
#### Prerequisites
Node.js (v14+)
MongoDB (Local or Atlas connection)

#### StepsClone the repository
```Bash
git clone https://github.com/your-repo/mongo-rule-engine.git
cd mongo-rule-engine
```

#### Install Dependencies
```Bash
npm install
```

#### Configure Database
Ensure MongoDB is running on mongodb://localhost:27017.
Optional: Edit config/db.js if using a remote URL or different credentials.

#### Start the Server
```Bash
npm start
```

On the first run, the system will automatically create the database TradeDB and populate it with seed data.

#### Access the Dashboard
Open browser to http://localhost:3000

### 6 . 🧪 Use Case Scenarios
#### Scenario 1: High-Value Corporate Bonds
##### Business Goal: Identify all transactions involving "Corporate Security" usage where the nominal amount exceeds 5 million.
Rule Logic:
```text
TRNUSAGE Equal To CORP SECURITY 
AND 
nominal_0 Greater Than 5000000
```

Generated Mongo Query:
```JSON
{
  "$expr": {
    "$and": [
      { "$eq": ["$trnusage", "CORP SECURITY"] },
      { "$gt": [{ "$ifNull": ["$nominal_0", 0] }, 5000000] }
    ]
  }
}
```
#### Scenario 2: Regulatory Reporting (Complex Grouping)
##### Business Goal: 
Flag transactions that are either "Commercial Paper" (CP) OR "Certificates of Deposit" (CD), but only if they are marked as Primary Secondary "S".
Rule Logic:
```text
PRIM_SEC Equal To S [AND]PL_INSTRUMENT Begins With CP [OR]PL_INSTRUMENT Begins With CD [SELECT/END]
```
##### Result:
The engine groups the OR conditions correctly and applies the AND condition to the result.

#### Scenario 3: Data Quality Audit
##### Business Goal: 
Find transactions where the instrument field is missing or null to prevent downstream failures.Rule 
Logic:
```text 
pl_instrument Equal To NULL (or empty string)
```
##### Technical Implementation: The QueryBuilder automatically handles NVL (Null Value Logic) ensuring safe comparisons even if fields are missing in the document.

### 📚 API Documentation1. 
#### 1. Workflow (Maker-Checker)
Method | # Endpoint | # Description | # Payload Example
--- | --- | --- | --- 
POST | /api/workflow/draft | Maker: Submit a new rule draft. | { "ruleId": "R1", "logic": [...], "user": "Alice" }
POST | /api/workflow/decision | Checker: Approve or Reject. | { "ruleId": "R1", "decision": "APPROVE", "user": "Bob" }

#### 2. Execution
Method | # Endpoint | # Description | # Payload Example
--- | --- | ---  | ---
POST | /api/evaluate | Run a rule against DB. Returns generated query and matches. | { "ruleId": "R1" }

#### 3. Read Operations
Method | # Endpoint | # Description
--- | --- | ---  
GET | /api/rules | List all rules (Dashboard view).
GET | /api/rules/:id | Get full details of a specific rule.
GET | /api/rules/ids | Get list of IDs (for Dropdowns).
GET | /api/rules/fields | Get list of available columns from Transactions.

#### ⚙️ Configuration & Extension
##### Adding New Operators
You do not need to touch the code to add new logic operators.
Open data/operators.json.
Add a new entry:
```JSON
{
  "uiCondition": "Ends With",
  "mongoOp": "$regexMatch",
  "category": "regex_ends_with"
}
```
Restart server. 
The new operator is now available in the UI and the Engine.

#### Adding Seed Data
Place any .json file in the data/ folder and add a sync line to utils/initData.js. 
The system uses upsert logic, so it is safe to restart the server multiple times without creating duplicate data.