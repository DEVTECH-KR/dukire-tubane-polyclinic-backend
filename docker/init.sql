-- Initialize Polyclinique Database
-- This script runs when the PostgreSQL container starts for the first time

-- Create extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm"; -- For full-text search optimization

-- Grant privileges
GRANT ALL PRIVILEGES ON DATABASE polyclinique TO postgres;

-- Create custom types/enums (TypeORM will handle most of these, but we can define them for clarity)
DO $$ 
BEGIN
    -- Admin roles
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'admin_role') THEN
        CREATE TYPE admin_role AS ENUM ('super_admin', 'admin', 'manager', 'editor', 'viewer');
    END IF;
    
    -- Appointment status
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'appointment_status') THEN
        CREATE TYPE appointment_status AS ENUM ('pending', 'validated', 'rejected', 'completed', 'cancelled');
    END IF;
    
    -- Contact message status
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'message_status') THEN
        CREATE TYPE message_status AS ENUM ('unread', 'read', 'replied');
    END IF;
    
    -- Newsletter subscriber status
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'subscriber_status') THEN
        CREATE TYPE subscriber_status AS ENUM ('active', 'unsubscribed');
    END IF;
END $$;

-- Output success message
DO $$ 
BEGIN
    RAISE NOTICE 'Polyclinique database initialized successfully!';
END $$;
