const pool = require('./pool');

const all = async (sql) => (await pool.query(sql)).rows;

const doctors = () =>
  all(`SELECT d.*, count(p.id)::int AS patients
       FROM doctor d LEFT JOIN patient p ON p.doctor_id = d.id
       GROUP BY d.id ORDER BY d.name`);

const nurses = () => all('SELECT * FROM nurse ORDER BY name');

const rooms = () =>
  all(`SELECT r.*, count(p.id)::int AS occupied
       FROM room r LEFT JOIN patient p ON p.room_number = r.number
       GROUP BY r.number ORDER BY r.number`);

module.exports = { doctors, nurses, rooms };
