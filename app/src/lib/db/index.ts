import Database from 'better-sqlite3';
import { join } from 'path';

// Define the path to the database file, which is in the project root
const dbPath = join(process.cwd(), 'findtimenow.db');

// Create a new instance of the database
const db = new Database(dbPath);

// Ensure the database connection is closed when the process exits
process.on('exit', () => db.close());

// Export the database instance to be used throughout the application
export default db;
