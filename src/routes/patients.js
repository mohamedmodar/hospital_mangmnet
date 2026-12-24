const { Router } = require('express');
const patients = require('../db/patients');
const staff = require('../db/staff');
const { patientSchema, idSchema } = require('../validation');

const router = Router();

router.param('id', (req, res, next, value) => {
  const id = idSchema.safeParse(value);
  if (!id.success) return res.status(404).render('error', { title: 'Not found', message: 'Patient not found.' });
  req.patientId = id.data;
  next();
});

async function renderForm(res, { status = 200, title, action, patient = {}, errors = [] }) {
  const [doctors, nurses, rooms] = await Promise.all([staff.doctors(), staff.nurses(), staff.rooms()]);
  res.status(status).render('patient-form', { title, action, patient, errors, doctors, nurses, rooms });
}

// Runs a save and turns expected failures into messages on the form.
async function save(req, res, form, store) {
  const parsed = patientSchema.safeParse(req.body ?? {});
  const fail = (errors) => renderForm(res, { ...form, status: 400, patient: req.body ?? {}, errors });
  if (!parsed.success) return fail(parsed.error.issues.map((issue) => issue.message));
  try {
    const found = await store(parsed.data);
    if (found === false) return notFound(res);
    return res.redirect('/patients');
  } catch (error) {
    if (error instanceof patients.RoomFullError) return fail([error.message]);
    if (error.code === '23503') return fail(['That doctor, nurse or room no longer exists.']);
    throw error;
  }
}

const notFound = (res) => res.status(404).render('error', { title: 'Not found', message: 'Patient not found.' });

router.get('/', async (req, res) => {
  const search = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  res.render('patients', { title: 'Patients', search, patients: await patients.list(search) });
});

router.get('/new', (req, res) => renderForm(res, { title: 'Admit a patient', action: '/patients' }));

router.post('/', (req, res) =>
  save(req, res, { title: 'Admit a patient', action: '/patients' }, patients.create));

router.get('/:id/edit', async (req, res) => {
  const patient = await patients.get(req.patientId);
  if (!patient) return notFound(res);
  return renderForm(res, { title: `Edit ${patient.name}`, action: `/patients/${patient.id}`, patient });
});

router.post('/:id', (req, res) =>
  save(req, res, { title: 'Edit patient', action: `/patients/${req.patientId}` }, (data) =>
    patients.update(req.patientId, data)));

router.post('/:id/delete', async (req, res) => {
  if (!(await patients.remove(req.patientId))) return notFound(res);
  return res.redirect('/patients');
});

module.exports = router;
