-- Rebuilds the database from scratch. Run it with: npm run db:setup
DROP TABLE IF EXISTS patient, doctor, nurse, room CASCADE;

CREATE TABLE doctor (
  id             INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name           TEXT NOT NULL,
  specialization TEXT NOT NULL,
  address        TEXT
);

CREATE TABLE nurse (
  id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name          TEXT NOT NULL,
  shift_details TEXT NOT NULL
);

CREATE TABLE room (
  number   INTEGER PRIMARY KEY,
  type     TEXT NOT NULL,
  capacity INTEGER NOT NULL CHECK (capacity > 0)
);

CREATE TABLE patient (
  id                INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name              TEXT NOT NULL,
  address           TEXT,
  disease           TEXT NOT NULL,
  treatment_details TEXT,
  -- A doctor or room with patients cannot be deleted. A nurse can; the patient is left unassigned.
  doctor_id         INTEGER NOT NULL REFERENCES doctor (id) ON DELETE RESTRICT,
  nurse_id          INTEGER REFERENCES nurse (id) ON DELETE SET NULL,
  room_number       INTEGER REFERENCES room (number) ON DELETE RESTRICT,
  admitted_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX patient_doctor_idx ON patient (doctor_id);
CREATE INDEX patient_room_idx ON patient (room_number);
