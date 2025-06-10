import Database from 'better-sqlite3';
import { readFileSync } from 'fs';
import { join } from 'path';

// Get the root directory of the app project
const projectRoot = process.cwd();

// Define the path for the SQLite database file in the project root
const dbPath = join(projectRoot, 'findtimenow.db');

// Create a new database instance. This will create the file if it doesn't exist.
// We'll use a try-catch block to handle potential errors, like if the file is locked.
let db;
try {
  db = new Database(dbPath);
} catch (error) {
  console.error('Failed to create or open database:', error);
  process.exit(1);
}

// Define the path to the schema file
const schemaPath = join(projectRoot, 'src', 'lib', 'db', 'schema.sql');

// Read the schema file
const schema = readFileSync(schemaPath, 'utf8');

// Execute the schema to create the tables
try {
  db.exec(schema);
  console.log('Database initialized successfully.');
  console.log(`Database file created at: ${dbPath}`);
} catch (error) {
  console.error('Error initializing database schema:', error);
} finally {
  // Always close the database connection
  if (db) {
    db.close();
    console.log('Database connection closed.');
  }
}
