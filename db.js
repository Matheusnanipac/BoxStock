const mysql = require("mysql2/promise");

const db = mysql.createPool({
  host: "localhost",
  user: "root",
  password: "senha",
  database: "estoque_autopecas",
});

module.exports = db;
