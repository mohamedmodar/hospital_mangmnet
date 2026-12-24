const path = require('node:path');
const express = require('express');
const helmet = require('helmet');
const staff = require('./db/staff');
const patientRoutes = require('./routes/patients');

const app = express();

app.set('views', path.join(__dirname, '../views'));
app.set('view engine', 'ejs');

app.use(helmet({ contentSecurityPolicy: { directives: { upgradeInsecureRequests: null } } }));
app.use(express.urlencoded({ extended: false, limit: '20kb' }));
app.use(express.static(path.join(__dirname, '../public')));

app.get('/', async (req, res) => {
  const [doctors, nurses, rooms] = await Promise.all([staff.doctors(), staff.nurses(), staff.rooms()]);
  res.render('dashboard', { title: 'Dashboard', doctors, nurses, rooms });
});
app.use('/patients', patientRoutes);

app.use((req, res) => res.status(404).render('error', { title: 'Not found', message: 'Page not found.' }));

// Express 5 sends rejected async handlers here.
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.status >= 400 && error.status < 500) {
    return res.status(error.status).render('error', { title: 'Bad request', message: 'The request could not be read.' });
  }
  console.error(error);
  return res.status(500).render('error', { title: 'Error', message: 'Something went wrong. Please try again.' });
});

module.exports = app;
