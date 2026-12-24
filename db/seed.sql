-- Invented sample data.
INSERT INTO doctor (name, specialization, address) VALUES
  ('Dr. Salma Adel', 'Cardiology', 'Smouha'),
  ('Dr. Karim Nabil', 'Orthopedics', 'Sidi Gaber'),
  ('Dr. Hana Fouad', 'Pediatrics', 'Roshdy');

INSERT INTO nurse (name, shift_details) VALUES
  ('Mona Samir', 'Morning, 7:00 to 15:00'),
  ('Youssef Ali', 'Night, 23:00 to 7:00');

INSERT INTO room (number, type, capacity) VALUES
  (101, 'Single', 1), (102, 'Double', 2), (201, 'Intensive care', 1);

INSERT INTO patient (name, address, disease, treatment_details, doctor_id, nurse_id, room_number) VALUES
  ('Omar Hassan', 'Miami', 'Arrhythmia', 'Monitoring and medication', 1, 1, 101),
  ('Laila Mostafa', 'Glim', 'Fractured wrist', 'Cast for six weeks', 2, 2, 102);
