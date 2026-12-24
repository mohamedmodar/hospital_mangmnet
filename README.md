# Hospital Management

[![Tests](https://github.com/mohamedmodar/hospital_mangmnet/actions/workflows/test.yml/badge.svg)](https://github.com/mohamedmodar/hospital_mangmnet/actions/workflows/test.yml)

A server-rendered app for admitting patients, assigning them a doctor, nurse and room, and seeing which beds are free.

![Dashboard with rooms, beds in use, doctors and nurses](docs/dashboard.png)

<details>
<summary>See the patients page</summary>

![Patients table with search, edit and delete](docs/patients.png)

</details>

**Stack:** Node.js, Express 5, PostgreSQL, EJS, Zod, Docker.

## What it does

- Admit, edit, search and delete patients.
- Show beds in use per room and patients per doctor.
- Refuse a full room, even when two people take the last bed at the same moment. The room row is locked while a patient is saved.

## Run it

With Docker:

```bash
docker compose up --build    # http://localhost:4000, with sample data
```

Without Docker, you need Node.js 20 or newer and PostgreSQL:

```bash
cp .env.example .env         # point DATABASE_URL at your database
npm install
npm run db:setup             # creates the tables; erases existing ones
npm run dev
```

The tests erase and rebuild their tables, so they use a database of their own, `hospital_test`. Create it, then run `npm test`.

## Data model

```mermaid
erDiagram
  DOCTOR ||--o{ PATIENT : treats
  NURSE |o--o{ PATIENT : "looks after"
  ROOM |o--o{ PATIENT : holds
```

The tables are in [`db/schema.sql`](db/schema.sql). A doctor or room with patients cannot be deleted.

## Not done yet

There is no sign-in, so keep it on your own machine and do not enter real patient data. All names in the sample data are invented.
