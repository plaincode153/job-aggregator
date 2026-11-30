-- Up Migration

CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL
);

CREATE TABLE jobs (
    id SERIAL PRIMARY KEY,
    data JSONB NOT NULL,
    users_id INTEGER NOT NULL REFERENCES users(id),
    CONSTRAINT jobs_data_has_id CHECK ((data->>'id') IS NOT NULL)
);

CREATE UNIQUE INDEX unique_job
ON jobs (users_id, (data->>'id'));

-- Down Migration

DROP TABLE jobs;
DROP TABLE users;