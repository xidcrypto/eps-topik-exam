import mysql from "mysql2/promise";

export function createDatabasePool(url: string) {
  return mysql.createPool({
    uri: url,
    charset: "utf8mb4",
    timezone: "Z",
    connectionLimit: 10,
    maxIdle: 5,
    idleTimeout: 60_000,
    connectTimeout: 5_000,
    waitForConnections: true,
    queueLimit: 50,
  });
}
