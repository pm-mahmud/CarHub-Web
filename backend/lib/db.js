import mysql from "mysql2/promise";

let pool = null;

// Connection pool: drop hoye gele notun connection nibe, ek shathe onek request handle korbe.
export const connectTODatabase = async () => {
  if (pool) return pool;

  pool = mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    enableKeepAlive: true,
  });

  return pool;
};

// Startup e ekbar check kori DB te pouchano jay kina.
export const checkDatabase = async () => {
  const db = await connectTODatabase();
  await db.query("SELECT 1");
};
