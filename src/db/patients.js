const pool = require('./pool');

// Every value goes in as a query parameter, never inside the SQL text.
const SELECT = `
  SELECT p.*, d.name AS doctor_name, n.name AS nurse_name
  FROM patient p
  JOIN doctor d ON d.id = p.doctor_id
  LEFT JOIN nurse n ON n.id = p.nurse_id`;

class RoomFullError extends Error {}

async function list(search = '') {
  const { rows } = await pool.query(
    `${SELECT}
     WHERE $1 = '' OR p.name ILIKE '%' || $1 || '%' OR p.disease ILIKE '%' || $1 || '%'
     ORDER BY p.admitted_at DESC, p.id DESC`,
    [search],
  );
  return rows;
}

async function get(id) {
  const { rows } = await pool.query(`${SELECT} WHERE p.id = $1`, [id]);
  return rows[0];
}

// Locks the room row so two admissions cannot take the last bed at the same time.
async function inTransaction(roomNumber, patientId, save) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    if (roomNumber !== null) {
      const room = await client.query('SELECT capacity FROM room WHERE number = $1 FOR UPDATE', [roomNumber]);
      const taken = await client.query(
        'SELECT count(*)::int AS total FROM patient WHERE room_number = $1 AND id IS DISTINCT FROM $2',
        [roomNumber, patientId],
      );
      if (room.rows[0] && taken.rows[0].total >= room.rows[0].capacity) {
        throw new RoomFullError(`Room ${roomNumber} is full.`);
      }
    }
    const result = await save(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

const values = (p) => [p.name, p.address, p.disease, p.treatment_details, p.doctor_id, p.nurse_id, p.room_number];

function create(patient) {
  return inTransaction(patient.room_number, null, async (client) => {
    const { rows } = await client.query(
      `INSERT INTO patient (name, address, disease, treatment_details, doctor_id, nurse_id, room_number)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
      values(patient),
    );
    return rows[0].id;
  });
}

function update(id, patient) {
  return inTransaction(patient.room_number, id, async (client) => {
    const { rowCount } = await client.query(
      `UPDATE patient SET name = $1, address = $2, disease = $3, treatment_details = $4,
         doctor_id = $5, nurse_id = $6, room_number = $7
       WHERE id = $8`,
      [...values(patient), id],
    );
    return rowCount > 0;
  });
}

async function remove(id) {
  const { rowCount } = await pool.query('DELETE FROM patient WHERE id = $1', [id]);
  return rowCount > 0;
}

module.exports = { list, get, create, update, remove, RoomFullError };
