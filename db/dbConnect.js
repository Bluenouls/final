//mysql 모듈 불러오기
const mysql = require('mysql2/promise');

// DB 연결 설정 
const dbConfig = {
  host: process.env.DBHOST,
  user: process.env.DBUSER,
  password: process.env.DBPASSWORD,                             
  database: process.env.DATABASE,
  connectionLimit: 5,
  dateStrings: true
};

const connectionPool = mysql.createPool(dbConfig);   

module.exports = connectionPool;