import Database from 'better-sqlite3';

const db = new Database('rosae.db');

try {
  console.log('🗑️  Deleting all booking records...');
  
  // Disable foreign key constraints
  db.pragma('foreign_keys = OFF');
  
  // Delete all bookings
  const result = db.prepare('DELETE FROM bookings;').run();
  
  console.log(`✅ Deleted ${result.changes} booking records`);
  
  // Reset AUTOINCREMENT if the table has one
  try {
    db.prepare("DELETE FROM sqlite_sequence WHERE name='bookings';").run();
    console.log('🔄 Reset booking ID counter');
  } catch (e) {
    // sqlite_sequence might not exist if no AUTOINCREMENT columns
    console.log('ℹ️  No AUTOINCREMENT to reset');
  }
  
  // Re-enable foreign key constraints
  db.pragma('foreign_keys = ON');
  
} catch (error) {
  console.error('❌ Error:', error.message);
} finally {
  db.close();
  console.log('🔒 Database connection closed');
}
