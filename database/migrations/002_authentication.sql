-- GudPals authentication and authorization foundation.
-- Run once in the Neon SQL Editor.

CREATE TABLE IF NOT EXISTS users (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'USER'
    CHECK (role IN ('USER', 'OWNER')),
  pin_hash TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_login_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_users_email
  ON users(email);

CREATE INDEX IF NOT EXISTS idx_users_role
  ON users(role);

CREATE INDEX IF NOT EXISTS idx_users_active
  ON users(is_active);

-- Only OWNER accounts may have a second-factor PIN.
ALTER TABLE users
  ADD CONSTRAINT owner_pin_required
  CHECK (
    (role = 'OWNER' AND pin_hash IS NOT NULL)
    OR
    (role = 'USER' AND pin_hash IS NULL)
  );