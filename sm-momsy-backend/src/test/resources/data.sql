-- Test data for H2
-- user: admin@sm.com Password: Admin@sm2026!1 (hash bcrypt)
-- Insert test admin user 
INSERT INTO users (
    id,
    first_name,
    last_name,
    email,
    password_hash,
    role,
    status,
    locations,
    language,
    permissions,
    created_at,
    updated_at
) VALUES (
    'a0000000-0000-0000-0000-000000000001',
    'Test',
    'Admin',
    'admin@sm.com',
    '$2a$12$gduqOqSQZhQJeTIgcDuak.gtRnQ858SJrR3DkTaNOQxwjEHoJ1Ipm',
    'ADMIN',
    'ACTIVE',
    'ITALY,UAE,BELGIUM',
    'EN',
    '{"users":{"view":true,"create":true,"edit":true,"delete":true},"orders":{"view":true,"create":true,"edit":true,"delete":true}}',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
);