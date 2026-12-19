CREATE TABLE app_user (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(254) NOT NULL UNIQUE,
  password_hash VARCHAR(100) NOT NULL,
  role VARCHAR(20) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE provider (
  id BIGSERIAL PRIMARY KEY,
  code VARCHAR(40) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  category VARCHAR(30) NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE TABLE service_type (
  id BIGSERIAL PRIMARY KEY,
  provider_id BIGINT NOT NULL REFERENCES provider(id) ON DELETE CASCADE,
  code VARCHAR(40) NOT NULL,
  name VARCHAR(100) NOT NULL,
  UNIQUE(provider_id, code)
);
INSERT INTO provider(code, name, category, active) VALUES
  ('IOCL', 'IndianOil', 'FUEL', TRUE),
  ('BPCL', 'Bharat Petroleum', 'FUEL', TRUE),
  ('HPCL', 'Hindustan Petroleum', 'FUEL', TRUE),
  ('NAYARA', 'Nayara Energy', 'FUEL', TRUE),
  ('JIO-BP', 'Jio-bp', 'FUEL & EV', TRUE),
  ('SHELL', 'Shell', 'FUEL & EV', TRUE),
  ('EV', 'EV Charging & Battery Swap', 'EV', TRUE);
INSERT INTO service_type(provider_id, code, name)
  SELECT id, service.code, service.name
  FROM provider
  JOIN (VALUES
    ('IOCL', 'petrol', 'Petrol'), ('IOCL', 'diesel', 'Diesel'), ('IOCL', 'cng', 'CNG'),
    ('BPCL', 'petrol', 'Petrol'), ('BPCL', 'diesel', 'Diesel'),
    ('HPCL', 'petrol', 'Petrol'), ('HPCL', 'diesel', 'Diesel'),
    ('NAYARA', 'petrol', 'Petrol'), ('NAYARA', 'diesel', 'Diesel'),
    ('JIO-BP', 'petrol', 'Petrol'), ('JIO-BP', 'ev-charging', 'EV Charging'),
    ('SHELL', 'petrol', 'Petrol'), ('SHELL', 'ev-charging', 'EV Charging'),
    ('EV', 'ev-charging', 'EV Charging'), ('EV', 'battery-swap', 'Battery Swap')
  ) AS service(provider_code, code, name) ON service.provider_code = provider.code;
CREATE TABLE station (
  id BIGSERIAL PRIMARY KEY,
  provider_id BIGINT NOT NULL REFERENCES provider(id),
  name VARCHAR(160) NOT NULL,
  address VARCHAR(300) NOT NULL,
  city VARCHAR(100) NOT NULL,
  state VARCHAR(100) NOT NULL,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  available BOOLEAN NOT NULL DEFAULT TRUE,
  operating_hours VARCHAR(80) NOT NULL DEFAULT '24 hours',
  price_per_unit NUMERIC(10,2),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE station_service (
  station_id BIGINT NOT NULL REFERENCES station(id) ON DELETE CASCADE,
  service_type_id BIGINT NOT NULL REFERENCES service_type(id) ON DELETE CASCADE,
  PRIMARY KEY(station_id, service_type_id)
);
CREATE TABLE vehicle (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
  type VARCHAR(20) NOT NULL,
  make VARCHAR(80) NOT NULL,
  model VARCHAR(80) NOT NULL,
  registration_number VARCHAR(20),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE booking (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES app_user(id),
  station_id BIGINT NOT NULL REFERENCES station(id),
  service_code VARCHAR(40) NOT NULL,
  vehicle_id BIGINT REFERENCES vehicle(id),
  scheduled_at TIMESTAMP WITH TIME ZONE,
  status VARCHAR(30) NOT NULL,
  payment_status VARCHAR(30) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX station_location_idx ON station(latitude, longitude);
CREATE INDEX station_provider_idx ON station(provider_id);
CREATE INDEX vehicle_user_idx ON vehicle(user_id);
CREATE INDEX booking_user_idx ON booking(user_id);
