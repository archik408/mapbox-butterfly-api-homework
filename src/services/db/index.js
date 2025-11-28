'use strict';

const lowdb = require('lowdb');
const FileAsync = require('lowdb/adapters/FileAsync');

let dbInstance = null;

/**
 * Initializes and returns the database singleton instance.
 *
 * @param {string} dbPath - Path to the database file
 * @returns {Promise<import('lowdb').LowdbAsync<any>>} LowDB database instance
 */
async function initDb(dbPath) {
  if (!dbInstance) {
    dbInstance = await lowdb(new FileAsync(dbPath));
    await dbInstance.read();
  }
  return dbInstance;
}

/**
 * Gets the database singleton instance.
 * Must be initialized first with initDb().
 *
 * @returns {import('lowdb').LowdbAsync<any>} LowDB database instance
 * @throws {Error} If database is not initialized
 */
function getDb() {
  if (!dbInstance) {
    throw new Error('Database not initialized. Call initDb() first.');
  }
  return dbInstance;
}

module.exports = {
  initDb,
  getDb
};
