const mysql = require('mysql2');

const pool = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: 'ns_774488',
    database: 'feeflow',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

const promisePool = pool.promise();

// Test connection
promisePool.getConnection()
    .then(conn => {
        console.log('✅ Database connected!');
        conn.release();
    })
    .catch(err => {
        console.log('❌ Database failed:', err.message);
    });

module.exports = promisePool;