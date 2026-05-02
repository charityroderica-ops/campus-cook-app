const mysql = require('mysql2');
require('dotenv').config();

// Koneksi awal (tanpa database dulu buat bikin databasenya)
const connection = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '' 
});

connection.connect(err => {
  if (err) {
    console.error('Gagal konek ke MySQL:', err);
    return;
  }
  console.log('Terhubung ke MySQL! Memulai setup database...');

  // 1. Buat Database
  connection.query("CREATE DATABASE IF NOT EXISTS campus_cook", (err) => {
    if (err) throw err;
    console.log('Database campus_cook SIAP!');

    // 2. Pindah ke Database
    connection.query("USE campus_cook", (err) => {
      if (err) throw err;

      // 3. Buat Tabel Users
      const sqlUsers = `
        CREATE TABLE IF NOT EXISTS users (
          id INT AUTO_INCREMENT PRIMARY KEY,
          full_name VARCHAR(255),
          email VARCHAR(255) UNIQUE,
          password VARCHAR(255),
          allergies TEXT
        )`;
      connection.query(sqlUsers, (err) => {
        if (err) throw err;
        console.log('Tabel users SIAP!');

        // 4. Buat Tabel Inventory
        const sqlInv = `
          CREATE TABLE IF NOT EXISTS inventory (
            id INT AUTO_INCREMENT PRIMARY KEY,
            user_id INT,
            name VARCHAR(255),
            emoji VARCHAR(10),
            calories INT DEFAULT 0,
            protein INT DEFAULT 0,
            carbs INT DEFAULT 0,
            fat INT DEFAULT 0,
            shelf INT DEFAULT 1
          )`;
        connection.query(sqlInv, (err) => {
          if (err) throw err;
          console.log('Tabel inventory SIAP!');
          console.log('SETUP SELESAI! Kamu bisa jalankan "node server.js" sekarang.');
          connection.end();
        });
      });
    });
  });
});
