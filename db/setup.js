const fs = require('node:fs');
const path = require('node:path');
const pool = require('../src/db/pool');

const read = (file) => fs.readFileSync(path.join(__dirname, file), 'utf8');

async function setup({ seed = true } = {}) {
  await pool.query(read('schema.sql'));
  if (seed) await pool.query(read('seed.sql'));
}

module.exports = setup;

if (require.main === module) {
  setup()
    .then(() => console.log('Database is ready.'))
    .catch((error) => {
      console.error('Database setup failed:', error.message);
      process.exitCode = 1;
    })
    .finally(() => pool.end());
}
