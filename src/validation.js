const { z } = require('zod');

// Blank form fields arrive as empty strings; store them as NULL.
const blankToNull = (value) => (typeof value === 'string' && value.trim() === '' ? null : value);
const optionalText = (max) => z.preprocess(blankToNull, z.string().trim().max(max).nullish().transform((v) => v ?? null));
const optionalId = z.preprocess(blankToNull, z.coerce.number().int().positive().max(2147483647).nullish().transform((v) => v ?? null));
const requiredText = (label, max) =>
  z.string({ error: `${label} is required.` }).trim().min(1, `${label} is required.`).max(max, `${label} is too long.`);

const patientSchema = z.object({
  name: requiredText('Name', 100),
  address: optionalText(200),
  disease: requiredText('Disease', 200),
  treatment_details: optionalText(1000),
  doctor_id: z.coerce.number({ error: 'Choose a doctor.' }).int().positive('Choose a doctor.').max(2147483647, 'Choose a doctor.'),
  nurse_id: optionalId,
  room_number: optionalId,
});

const idSchema = z.coerce.number().int().positive().max(2147483647);

module.exports = { patientSchema, idSchema };
