CREATE TABLE provider_configuration (
  id BIGSERIAL PRIMARY KEY,
  provider_id BIGINT NOT NULL UNIQUE REFERENCES provider(id),
  integration_mode VARCHAR(10) NOT NULL,
  base_url VARCHAR(500) NOT NULL DEFAULT '',
  timeout_ms INTEGER NOT NULL,
  auth_mode VARCHAR(30) NOT NULL,
  updated_by BIGINT REFERENCES app_user(id),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE admin_audit (
  id BIGSERIAL PRIMARY KEY,
  actor_user_id BIGINT NOT NULL REFERENCES app_user(id),
  provider_id BIGINT NOT NULL REFERENCES provider(id),
  action VARCHAR(60) NOT NULL,
  details TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE outlet_station_assignment (
  id BIGSERIAL PRIMARY KEY,
  outlet_user_id BIGINT NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
  station_id BIGINT NOT NULL REFERENCES station(id) ON DELETE CASCADE,
  UNIQUE(outlet_user_id, station_id)
);
CREATE INDEX outlet_assignment_user_idx ON outlet_station_assignment(outlet_user_id);
