//rule translator that takes the rules from the frontend and converts them into a native MongoDB query using the operator mappings from the database

const { getDB } = require('../config/db');

const buildNativeQuery = async (rules) => {
    let orGroups = [];
    let currentAndGroup = [];
    const db = getDB();

    const conditions = [...new Set(rules.map(r => r.condition))];
    const operators = await db.collection('OperatorMappings').find({ uiCondition: { $in: conditions } }).toArray();
    const opMap = new Map();
    operators.forEach(op => opMap.set(op.uiCondition, op));
// takes the rules and converts them into a native MongoDB query using the operator mappings from the database -- output is the mongodb query
    for (const r of rules) {
        const field = "$" + r.parameter.toLowerCase();
        let value = r.value;
        let mongoExpr;

        // Type Conversion
        let fieldRef;
        if (r.dataType === 'Number') {
            fieldRef = { $ifNull: [field, 0] };
            value = Number(value);
        } else if (r.dataType === 'Date') {
            fieldRef = { $ifNull: [field, new Date("1999-01-01")] };
            const [d, m, y] = value.split('-'); 
            value = new Date(y, m - 1, d);
        } else {
            fieldRef = { $toUpper: { $ifNull: [field, "NULL"] } };
            value = value ? value.toUpperCase() : "";
        }

        // Operator Logic
        const opConfig = opMap.get(r.condition);
        if (!opConfig) {
            mongoExpr = { $eq: [fieldRef, value] };
        } else {
            const { mongoOp, category } = opConfig;
            switch (category) {
                case 'comparison': mongoExpr = { [mongoOp]: [fieldRef, value] }; break;
                case 'regex_contains': mongoExpr = { [mongoOp]: { input: fieldRef, regex: value, options: "i" } }; break;
                case 'regex_starts_with': mongoExpr = { [mongoOp]: { input: fieldRef, regex: "^" + value, options: "i" } }; break;
                case 'regex_not_contains': mongoExpr = { $not: { [mongoOp]: { input: fieldRef, regex: value, options: "i" } } }; break;
                default: mongoExpr = { $eq: [fieldRef, value] };
            }
        }
        currentAndGroup.push(mongoExpr);

        // Grouping
        const op = r.operator ? r.operator.toUpperCase() : "SELECT";
        if (op === 'OR' || op === 'SELECT') {
            if (currentAndGroup.length > 0) {
                orGroups.push(currentAndGroup.length === 1 ? currentAndGroup[0] : { $and: currentAndGroup });
            }
            currentAndGroup = [];
        }
    }

    if (orGroups.length === 0) return {};
    return { $expr: (orGroups.length === 1 ? orGroups[0] : { $or: orGroups }) };
};

module.exports = buildNativeQuery;