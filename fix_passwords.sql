-- Run this in Supabase SQL Editor to fix the password hashes

-- Fix admin password (admin123)
UPDATE admin
SET password_hash = '$2b$12$eShUmMP.6xHp9SvzvNpWCul4UWuM31LE6LhrGrlAs4ZzqIdrVH8XS'
WHERE email = 'admin@cityparking.com';

-- Fix driver password (test123)
UPDATE driver
SET password_hash = '$2b$12$FNLYRGcPEAUxwsLhRUB98.DWzRD6GXi6QGJgt/Aq04BlexJi5UmGC'
WHERE email = 'test@cityparking.com';
