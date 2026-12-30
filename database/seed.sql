-- Seed users (passwords are hashed 'password123' via bcrypt)
INSERT INTO users (email, password_hash, role) VALUES
  ('admin@example.com', '$2a$10$5Ff1S9rGwdR4YLuz2AIwpeROtHHCRund0rAboYArSt/OVrmnvmG6O', 'admin'),
  ('staff@example.com', '$2a$10$5Ff1S9rGwdR4YLuz2AIwpeROtHHCRund0rAboYArSt/OVrmnvmG6O', 'staff')
ON CONFLICT (email) DO NOTHING;

-- Seed invoices
INSERT INTO invoices (user_id, client_name, amount, tax, due_date, status) VALUES
  (1, 'Acme Corp', 1500.00, 150.00, '2026-01-15', 'paid'),
  (1, 'Globex LLC', 850.00, 85.00, '2026-02-01', 'pending'),
  (2, 'Stark Industries', 2200.00, 220.00, '2026-02-10', 'overdue')
ON CONFLICT DO NOTHING;

-- Seed expenses
INSERT INTO expenses (user_id, category, amount, expense_date, description) VALUES
  (1, 'Software', 99.00, '2026-01-05', 'Monthly SaaS subscription'),
  (1, 'Office Supplies', 45.50, '2026-01-12', 'Printer paper and ink'),
  (2, 'Travel', 120.00, '2026-01-20', 'Client meeting transport')
ON CONFLICT DO NOTHING;