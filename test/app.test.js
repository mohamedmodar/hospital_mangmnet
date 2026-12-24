const { test, before, beforeEach, after } = require('node:test');
const assert = require('node:assert/strict');

// Tests rebuild the tables, so they only ever run against a separate database.
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL || 'postgres://hospital:hospital@localhost:5432/hospital_test';

const request = require('supertest');
const app = require('../src/app');
const pool = require('../src/db/pool');
const setup = require('../db/setup');

const patient = { name: 'Nour Said', address: '', disease: 'Asthma', treatment_details: '', doctor_id: 1, nurse_id: '', room_number: '' };
const post = (url, body) => request(app).post(url).type('form').send(body);
const count = async () => (await pool.query('SELECT count(*)::int AS n FROM patient')).rows[0].n;

before(() => pool.query('SELECT 1'));
beforeEach(() => setup());
after(() => pool.end());

test('dashboard shows rooms, doctors and nurses', async () => {
  const res = await request(app).get('/').expect(200);
  assert.match(res.text, /2 of 4 beds in use/);
  assert.match(res.text, /Dr\. Salma Adel/);
});

test('admits a patient', async () => {
  await post('/patients', patient).expect(302).expect('Location', '/patients');
  const res = await request(app).get('/patients').expect(200);
  assert.match(res.text, /Nour Said/);
});

test('rejects a patient with no name or doctor and keeps the form values', async () => {
  const res = await post('/patients', { ...patient, name: ' ', doctor_id: '' }).expect(400);
  assert.match(res.text, /Name is required/);
  assert.match(res.text, /Choose a doctor/);
  assert.match(res.text, /value="Asthma"/);
  assert.equal(await count(), 2);
});

test('stores SQL in a field as plain text', async () => {
  const name = "x'); DROP TABLE patient; --";
  await post('/patients', { ...patient, name }).expect(302);
  const { rows } = await pool.query('SELECT name FROM patient ORDER BY id DESC LIMIT 1');
  assert.equal(rows[0].name, name);
});

test('escapes HTML in patient details', async () => {
  await post('/patients', { ...patient, name: '<script>alert(1)</script>' }).expect(302);
  const res = await request(app).get('/patients');
  assert.ok(!res.text.includes('<script>alert(1)'));
});

test('refuses a full room, also when two patients arrive together', async () => {
  const full = await post('/patients', { ...patient, room_number: 101 }).expect(400);
  assert.match(full.text, /Room 101 is full/);
  const both = await Promise.all([1, 2].map(() => post('/patients', { ...patient, room_number: 201 })));
  assert.deepEqual(both.map((r) => r.status).sort(), [302, 400]);
});

test('edits a patient who stays in a full room', async () => {
  await post('/patients/1', { ...patient, name: 'Omar H.', room_number: 101 }).expect(302);
  const { rows } = await pool.query('SELECT name FROM patient WHERE id = 1');
  assert.equal(rows[0].name, 'Omar H.');
});

test('searches by name or disease', async () => {
  const res = await request(app).get('/patients').query({ q: 'wrist' });
  assert.match(res.text, /Laila Mostafa/);
  assert.doesNotMatch(res.text, /Omar Hassan/);
});

test('deletes a patient', async () => {
  await post('/patients/1/delete').expect(302);
  assert.equal(await count(), 1);
});

test('answers 404 for unknown patients and pages', async () => {
  await request(app).get('/patients/999/edit').expect(404);
  await request(app).get('/patients/abc/edit').expect(404);
  await post('/patients/999', patient).expect(404);
  await request(app).get('/nope').expect(404);
});

test('rejects a doctor who does not exist', async () => {
  const res = await post('/patients', { ...patient, doctor_id: 999 }).expect(400);
  assert.match(res.text, /no longer exists/);
});
