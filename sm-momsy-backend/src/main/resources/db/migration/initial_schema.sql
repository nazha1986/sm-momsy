-- SM Momsy OMS - Consolidated Database Schema
-- PostgreSQL 16

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- CREATE ENUM TYPES
-- =====================================================

CREATE TYPE user_role AS ENUM ('ADMIN', 'OPERATOR', 'VIEWER');
CREATE TYPE user_status AS ENUM ('ACTIVE', 'DISABLED');
CREATE TYPE language_type AS ENUM ('IT', 'EN');
CREATE TYPE audit_action_type AS ENUM (
    'CREATE', 
    'UPDATE', 
    'DELETE', 
    'READ',
    'LOGIN', 
    'LOGOUT',
    'LOGIN_FAILED',
    'PASSWORD_RESET',
    'PASSWORD_CHANGE',
    'STATUS_CHANGE', 
    'ROLE_CHANGE',
    'PERMISSION_CHANGE',
    'ACCOUNT_LOCKED',
    'ACCOUNT_UNLOCKED',
    'TRACKING_PAUSE',
    'TRACKING_RESUME',
    'TRACKING_COMPLETE',
    'ALERT_RESOLVE',
    'MANUAL_REFRESH',
    'BULK_UPDATE', 
    'BULK_DELETE'
);

CREATE TYPE audit_criticality AS ENUM (
    'LOW', 
    'MEDIUM', 
    'HIGH', 
    'CRITICAL'
);

CREATE TYPE audit_resource_type AS ENUM (
    'USERS', 
    'TRACK_CONTAINER', 
    'ORDERS', 
    'CLIENTS', 
    'PRODUCTS', 
    'BILLS', 
    'DASHBOARD', 
    'PROFILE', 
    'ALERTS', 
    'SETTINGS'
);

CREATE TYPE lifecycle_state AS ENUM (
    'CREATED',
    'PENDING_DATA',
    'CARRIER_UNAVAILABLE',
    'BOOKING_CONFIRMED',
    'LOADED',
    'DEPARTED',
    'IN_TRANSIT',
    'ARRIVED_AT_PORT',
    'CUSTOMS_CLEARANCE',
    'OUT_FOR_DELIVERY',
    'DELIVERED',
    'CANCELLED',
    'LOST'
);

CREATE TYPE exception_state AS ENUM (
    'DELAYED',
    'SEVERE_DELAY',
    'REROUTED',
    'HELD_AT_CUSTOMS',
    'DAMAGED',
    'WEATHER_DELAY',
    'PORT_CONGESTION',
    'ROLLOVER',
    'UNKNOWN_ISSUE'
);

CREATE TYPE system_state AS ENUM (
    'TRACKING_ACTIVE',
    'TRACKING_PAUSED',
    'NO_DATA_AVAILABLE',
    'MANUAL_UPDATE',
    'TRACKING_COMPLETED'
);

CREATE TYPE event_type AS ENUM (
    'DEPARTED',
    'IN_TRANSIT',
    'ARRIVED_PORT',
    'IN_CUSTOMS',
    'CUSTOMS_RELEASED',
    'OUT_FOR_DELIVERY',
    'DELIVERED',
    'DELAYED',
    'ON_HOLD',
    'RETURNED',
    'LOADED',
    'UNKNOWN'
);

CREATE TYPE alert_type AS ENUM (
    'DELAY',
    'ETA_CHANGE',
    'CUSTOMS_ISSUE',
    'DOCUMENTATION',
    'EXPIRING_SOON',
    'NO_UPDATE',
    'CARRIER_ERROR',
    'ARRIVAL_IMMINENT',
    'PORT_CONGESTION',
    'ROLLOVER',
    'WEATHER_DELAY',
    'OTHER'
);

CREATE TYPE alert_severity AS ENUM (
    'INFO',
    'WARNING',
    'ERROR',
    'CRITICAL'
);

CREATE TYPE tracking_number_type AS ENUM (
    'EQUIPMENT_REFERENCE',
    'CARRIER_BOOKING_REFERENCE', 
    'TRANSPORT_DOCUMENT_REFERENCE',
    'UNKNOWN'
);

-- =====================================================
-- TABLE: locations
-- =====================================================
CREATE TABLE locations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    country VARCHAR(100) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX idx_locations_code ON locations(code) WHERE deleted_at IS NULL;
CREATE INDEX idx_locations_is_active ON locations(is_active) WHERE deleted_at IS NULL;

COMMENT ON TABLE locations IS 'Master table for all operational locations';

-- Insert default locations
INSERT INTO locations (code, name, country) VALUES
('ITALY', 'Italy', 'Italy'),
('UAE', 'United Arab Emirates', 'United Arab Emirates'),
('BELGIUM', 'Belgium', 'Belgium');

-- =====================================================
-- TABLE: users
-- =====================================================
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Anagrafica
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    phone VARCHAR(20),
    whatsapp_phone VARCHAR(20),
    
    -- Autenticazione
    password_hash VARCHAR(255) NOT NULL,
    role user_role NOT NULL DEFAULT 'VIEWER',
    status user_status NOT NULL DEFAULT 'ACTIVE',
    
    -- Operativo
    primary_location_id UUID NOT NULL,
    language language_type NOT NULL DEFAULT 'EN',
    
    -- Permessi (JSON per flessibilità)
    permissions JSONB NOT NULL DEFAULT '{}'::jsonb,
    
    -- Notifiche
    email_notifications BOOLEAN NOT NULL DEFAULT TRUE,
    whatsapp_notifications BOOLEAN NOT NULL DEFAULT FALSE,
    in_app_notifications BOOLEAN NOT NULL DEFAULT TRUE,
    notification_start_time TIME NOT NULL DEFAULT '08:00:00',
    notification_end_time TIME NOT NULL DEFAULT '20:00:00',
    
    -- Tracking
    last_login TIMESTAMP WITH TIME ZONE,
    last_login_ip VARCHAR(45),
    failed_attempts INTEGER NOT NULL DEFAULT 0,
    locked_until TIMESTAMP WITH TIME ZONE,
    last_password_change TIMESTAMP WITH TIME ZONE,
    
    -- Avatar
    avatar_url VARCHAR(500),
    
    -- Audit fields
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by UUID,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by UUID,
    deleted_at TIMESTAMP WITH TIME ZONE,
    
    -- Foreign Keys
    CONSTRAINT fk_primary_location FOREIGN KEY (primary_location_id) 
        REFERENCES locations(id) ON DELETE RESTRICT,
    CONSTRAINT fk_created_by FOREIGN KEY (created_by) 
        REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT fk_updated_by FOREIGN KEY (updated_by) 
        REFERENCES users(id) ON DELETE SET NULL
);

-- Indexes for users table
CREATE INDEX idx_users_email ON users(email) WHERE deleted_at IS NULL;
CREATE INDEX idx_users_status ON users(status) WHERE deleted_at IS NULL;
CREATE INDEX idx_users_role ON users(role) WHERE deleted_at IS NULL;
CREATE INDEX idx_users_primary_location ON users(primary_location_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_users_created_at ON users(created_at) WHERE deleted_at IS NULL;
CREATE INDEX idx_users_last_login ON users(last_login) WHERE deleted_at IS NULL;

-- Full-text search index
CREATE INDEX idx_users_fulltext ON users USING GIN(
    to_tsvector('english', 
        COALESCE(first_name, '') || ' ' || 
        COALESCE(last_name, '') || ' ' || 
        COALESCE(email, '')
    )
) WHERE deleted_at IS NULL;

COMMENT ON TABLE users IS 'User system with authentication and authorization';
COMMENT ON COLUMN users.permissions IS 'Granular permissions in JSON format';
COMMENT ON COLUMN users.primary_location_id IS 'Main location for the user';

-- =====================================================
-- TABLE: user_locations (Many-to-Many)
-- =====================================================
CREATE TABLE user_locations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL,
    location_id UUID NOT NULL,
    is_primary BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT fk_user_location_user FOREIGN KEY (user_id) 
        REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_user_location_location FOREIGN KEY (location_id) 
        REFERENCES locations(id) ON DELETE CASCADE,
    CONSTRAINT uk_user_location UNIQUE (user_id, location_id)
);

CREATE INDEX idx_user_locations_user ON user_locations(user_id);
CREATE INDEX idx_user_locations_location ON user_locations(location_id);
CREATE INDEX idx_user_locations_primary ON user_locations(is_primary);

COMMENT ON TABLE user_locations IS 'Many-to-many relationship between users and locations';

-- =====================================================
-- TABLE: refresh_tokens
-- =====================================================
CREATE TABLE refresh_tokens (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL,
    token VARCHAR(500) NOT NULL UNIQUE,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    revoked_at TIMESTAMP WITH TIME ZONE,
    
    CONSTRAINT fk_refresh_token_user FOREIGN KEY (user_id) 
        REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX idx_refresh_tokens_user_id ON refresh_tokens(user_id);
CREATE INDEX idx_refresh_tokens_token ON refresh_tokens(token) WHERE revoked_at IS NULL;
CREATE INDEX idx_refresh_tokens_expires_at ON refresh_tokens(expires_at) WHERE revoked_at IS NULL;

COMMENT ON TABLE refresh_tokens IS 'Refresh tokens for JWT authentication';

-- =====================================================
-- TABLE: password_reset_tokens
-- =====================================================
CREATE TABLE password_reset_tokens (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) NOT NULL,
    otp_hash VARCHAR(255) NOT NULL,
    reset_token VARCHAR(255) UNIQUE,
    otp_verified BOOLEAN NOT NULL DEFAULT FALSE,
    used BOOLEAN NOT NULL DEFAULT FALSE,
    attempts INTEGER NOT NULL DEFAULT 0,
    ip_address VARCHAR(45),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    verified_at TIMESTAMP WITH TIME ZONE,
    used_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX idx_password_reset_email ON password_reset_tokens(email);
CREATE INDEX idx_password_reset_otp_hash ON password_reset_tokens(otp_hash);
CREATE INDEX idx_password_reset_token ON password_reset_tokens(reset_token);
CREATE INDEX idx_password_reset_expires_at ON password_reset_tokens(expires_at);

COMMENT ON TABLE password_reset_tokens IS 'Password reset OTP tokens and reset tokens';
COMMENT ON COLUMN password_reset_tokens.otp_hash IS 'Bcrypt hash of the 6-digit OTP code';
COMMENT ON COLUMN password_reset_tokens.reset_token IS 'Temporary token issued after OTP verification';

-- =====================================================
-- TABLE: audit_logs
-- =====================================================
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID,
    location_id UUID,
    
    -- Action details
    action audit_action_type NOT NULL,
    criticality audit_criticality NOT NULL DEFAULT 'MEDIUM',
    entity_type VARCHAR(100) NOT NULL,
    entity_id UUID,
    resource_type audit_resource_type,
    
    -- Changes tracking
    old_values JSONB,
    new_values JSONB,
    changes_summary TEXT,
    message TEXT,
    
    -- Request details
    ip_address VARCHAR(45),
    user_agent TEXT,
    request_url TEXT,
    request_method VARCHAR(10),
    
    -- Timing
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    -- Foreign Keys
    CONSTRAINT fk_audit_log_user FOREIGN KEY (user_id) 
        REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT fk_audit_log_location FOREIGN KEY (location_id) 
        REFERENCES locations(id) ON DELETE SET NULL
);

CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_location_id ON audit_logs(location_id);
CREATE INDEX idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at);
CREATE INDEX idx_audit_logs_action ON audit_logs(action);
CREATE INDEX idx_audit_logs_criticality ON audit_logs(criticality);
CREATE INDEX idx_audit_logs_resource_type ON audit_logs(resource_type);
CREATE INDEX idx_audit_logs_entity_timeline ON audit_logs(entity_type, entity_id, created_at DESC);

COMMENT ON TABLE audit_logs IS 'Comprehensive audit trail for all actions';
COMMENT ON COLUMN audit_logs.changes_summary IS 'Human-readable summary of changes';
COMMENT ON COLUMN audit_logs.criticality IS 'Severity level of the audit event';
COMMENT ON COLUMN audit_logs.resource_type IS 'High-level resource category for filtering';
COMMENT ON COLUMN audit_logs.message IS 'Human-readable audit message';

-- =====================================================
-- TABLE: ports
-- =====================================================
CREATE TABLE ports (
    port_number VARCHAR(20) PRIMARY KEY,
    port_name VARCHAR(255) NOT NULL,
    
    -- Dati di Regione inclusi direttamente
    region_number VARCHAR(20),
    region_name VARCHAR(255),
    
    -- Dati di Paese inclusi direttamente
    country_code VARCHAR(100),
    country_name VARCHAR(255),
    
    -- Coordinate
    latitude DECIMAL(10, 6),
    longitude DECIMAL(10, 6),
    
    -- Timestamp
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX idx_ports_region_number ON ports(region_number);
CREATE INDEX idx_ports_country_code ON ports(country_code);
CREATE INDEX idx_ports_name ON ports(port_name);
CREATE INDEX idx_ports_region_name ON ports(region_name);
CREATE INDEX idx_ports_country_name ON ports(country_name);
CREATE INDEX idx_ports_created_at ON ports(created_at);

COMMENT ON COLUMN ports.created_at IS 'Timestamp when port record was created';

-- =====================================================
-- TABLE: geo_locations
-- =====================================================
CREATE TABLE geo_locations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    location_code VARCHAR(50) UNIQUE,
    location_name VARCHAR(255) NOT NULL,
    
    -- Geographic data
    country_code VARCHAR(10),
    country_name VARCHAR(100),
    region_name VARCHAR(100),
    
    -- Coordinates
    latitude DECIMAL(10, 6),
    longitude DECIMAL(10, 6),
    
    -- Source info
    source VARCHAR(50), -- 'NOMINATIM', 'MANUAL', 'CARRIER'
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX idx_geo_locations_code ON geo_locations(location_code);
CREATE INDEX idx_geo_locations_name ON geo_locations(location_name);
CREATE INDEX idx_geo_locations_country ON geo_locations(country_code);
CREATE INDEX idx_geo_locations_created_at ON geo_locations(created_at);

COMMENT ON TABLE geo_locations IS 'Generic geographic locations that may not be ports';
COMMENT ON COLUMN geo_locations.source IS 'Source of location data: NOMINATIM, MANUAL, CARRIER';

-- =====================================================
-- TABLE: carriers
-- =====================================================
CREATE TABLE carriers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code VARCHAR(10) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    api_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    api_base_url VARCHAR(500),
    logo_url VARCHAR(500),
    api_config JSONB DEFAULT '{}'::jsonb,
    polling_config JSONB DEFAULT '{}'::jsonb,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX idx_carriers_code ON carriers(code) WHERE deleted_at IS NULL;
CREATE INDEX idx_carriers_is_active ON carriers(is_active) WHERE deleted_at IS NULL;
CREATE INDEX idx_carrier_api_config_gin ON carriers USING GIN (api_config);

COMMENT ON TABLE carriers IS 'Master table for shipping carriers/companies';

-- =====================================================
-- TABLE: tracking_containers
-- =====================================================
CREATE TABLE tracking_containers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tracking_number VARCHAR(50) NOT NULL,
    tracking_number_type tracking_number_type DEFAULT 'UNKNOWN',
    carrier_id UUID NOT NULL,
    description TEXT,
    origin_port_number VARCHAR(20),
    destination_port_number VARCHAR(20),
    
    -- States
    lifecycle_state lifecycle_state NOT NULL DEFAULT 'CREATED',
    exception_state exception_state,
    system_state system_state NOT NULL DEFAULT 'TRACKING_ACTIVE',
    pause_reason TEXT,
    
    -- Location & ETA
    current_location VARCHAR(200),
    current_location_id UUID,
    current_eta TIMESTAMP WITH TIME ZONE,
    original_eta TIMESTAMP WITH TIME ZONE,
    delay_days INTEGER DEFAULT 0,
    container_load_datetime TIMESTAMP WITH TIME ZONE,
    
    -- Progress tracking
    progress_percentage INTEGER DEFAULT 0 CHECK (progress_percentage >= 0 AND progress_percentage <= 100),
    progress JSONB DEFAULT NULL,
    progress_80_reached BOOLEAN DEFAULT FALSE,
    completion_notification_sent BOOLEAN DEFAULT FALSE,
    
    -- Configuration
    config JSONB NOT NULL DEFAULT '{}'::jsonb,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    
    -- Polling
    last_poll_at TIMESTAMP WITH TIME ZONE,
    next_poll_at TIMESTAMP WITH TIME ZONE,
    failed_poll_attempts INTEGER NOT NULL DEFAULT 0,
    last_poll_error TEXT,
    last_raw_response JSONB,
    
    -- Integration
    carrier_integration_pending BOOLEAN NOT NULL DEFAULT TRUE,
    
    -- Completion
    completed_at TIMESTAMP WITH TIME ZONE,
    completion_notes TEXT,
    
    -- Audit
    created_by UUID NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP WITH TIME ZONE,
    
    -- Foreign Keys
    CONSTRAINT fk_tracking_carrier FOREIGN KEY (carrier_id) 
        REFERENCES carriers(id) ON DELETE RESTRICT,
    CONSTRAINT fk_tracking_created_by FOREIGN KEY (created_by) 
        REFERENCES users(id) ON DELETE RESTRICT,
    CONSTRAINT fk_tracking_origin_port FOREIGN KEY (origin_port_number) 
        REFERENCES ports(port_number) ON DELETE SET NULL,
    CONSTRAINT fk_tracking_destination_port FOREIGN KEY (destination_port_number) 
        REFERENCES ports(port_number) ON DELETE SET NULL,
    CONSTRAINT fk_tracking_current_location FOREIGN KEY (current_location_id) 
        REFERENCES geo_locations(id) ON DELETE SET NULL,
    
    -- Constraints
    CONSTRAINT check_config_required_fields 
    CHECK (
        config ? 'maxDurationDays' AND
        config ? 'checkFrequency' AND
        config ? 'notifications'
    ),
    CONSTRAINT check_eta_dates_relaxed 
    CHECK (
        (current_eta IS NULL OR original_eta IS NULL) OR
        (current_eta >= original_eta - INTERVAL '365 days')
    )
);

-- Unique constraint for non-deleted records only
CREATE UNIQUE INDEX tracking_containers_tracking_number_unique 
ON tracking_containers(tracking_number) 
WHERE deleted_at IS NULL;

-- Indexes
CREATE INDEX idx_tracking_carrier ON tracking_containers(carrier_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_tracking_lifecycle_state ON tracking_containers(lifecycle_state) WHERE deleted_at IS NULL;
CREATE INDEX idx_tracking_system_state ON tracking_containers(system_state) WHERE deleted_at IS NULL;
CREATE INDEX idx_tracking_expires_at ON tracking_containers(expires_at) WHERE deleted_at IS NULL;
CREATE INDEX idx_tracking_next_poll_at ON tracking_containers(next_poll_at) WHERE deleted_at IS NULL AND system_state = 'TRACKING_ACTIVE';
CREATE INDEX idx_tracking_created_by ON tracking_containers(created_by) WHERE deleted_at IS NULL;
CREATE INDEX idx_tracking_config_gin ON tracking_containers USING GIN (config);
CREATE INDEX idx_tracking_active_polling ON tracking_containers(next_poll_at, carrier_id) 
    WHERE system_state = 'TRACKING_ACTIVE' AND deleted_at IS NULL AND carrier_integration_pending = FALSE;
CREATE INDEX idx_tracking_composite_filter ON tracking_containers(carrier_id, system_state, lifecycle_state, created_at DESC)
    WHERE deleted_at IS NULL;
CREATE INDEX idx_tracking_origin_port ON tracking_containers(origin_port_number) WHERE deleted_at IS NULL;
CREATE INDEX idx_tracking_destination_port ON tracking_containers(destination_port_number) WHERE deleted_at IS NULL;
CREATE INDEX idx_tracking_current_location ON tracking_containers(current_location_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_tracking_load_datetime ON tracking_containers(container_load_datetime) WHERE deleted_at IS NULL;
CREATE INDEX idx_tracking_last_raw_response ON tracking_containers USING GIN (last_raw_response);
CREATE INDEX idx_tracking_progress_percentage ON tracking_containers(progress_percentage) WHERE deleted_at IS NULL;
CREATE INDEX idx_tracking_progress_gin ON tracking_containers USING GIN (progress);
CREATE INDEX idx_tracking_progress_80 ON tracking_containers(progress_80_reached) 
    WHERE deleted_at IS NULL AND progress_80_reached = FALSE;
CREATE INDEX idx_tracking_completion_notif ON tracking_containers(completion_notification_sent) 
    WHERE deleted_at IS NULL AND completion_notification_sent = FALSE;
CREATE INDEX idx_tracking_number_type ON tracking_containers(tracking_number_type) WHERE deleted_at IS NULL;

COMMENT ON TABLE tracking_containers IS 'Main tracking container records';
COMMENT ON COLUMN tracking_containers.lifecycle_state IS 'Current lifecycle stage of shipment';
COMMENT ON COLUMN tracking_containers.exception_state IS 'Current exception/problem state if any';
COMMENT ON COLUMN tracking_containers.system_state IS 'System tracking state (active/paused/completed/etc)';
COMMENT ON COLUMN tracking_containers.config IS 'JSON: maxDurationDays, checkFrequency, notifications';
COMMENT ON COLUMN tracking_containers.carrier_integration_pending IS 'TRUE if waiting for first successful poll';
COMMENT ON COLUMN tracking_containers.failed_poll_attempts IS 'Numero di tentativi falliti consecutivi - reset a 0 dopo successo';
COMMENT ON COLUMN tracking_containers.last_poll_error IS 'Ultimo messaggio di errore ricevuto durante il polling';
COMMENT ON COLUMN tracking_containers.last_raw_response IS 'Last raw response from carrier API for debugging';
COMMENT ON COLUMN tracking_containers.origin_port_number IS 'Origin port reference (foreign key to ports table)';
COMMENT ON COLUMN tracking_containers.destination_port_number IS 'Destination port reference (foreign key to ports table)';
COMMENT ON COLUMN tracking_containers.current_location_id IS 'Current geographic location (can be port or other location) - FK to geo_locations';
COMMENT ON COLUMN tracking_containers.current_location IS 'Human-readable current location description from carrier';
COMMENT ON COLUMN tracking_containers.container_load_datetime IS 'Date and time when container was loaded on vessel';
COMMENT ON COLUMN tracking_containers.progress_percentage IS 'Shipment progress percentage from 0 to 100';
COMMENT ON COLUMN tracking_containers.progress IS 'Full progress object as JSON (TrackingProgressResponse)';
COMMENT ON COLUMN tracking_containers.progress_80_reached IS 'Flag indicating if 80% progress threshold was reached (for coming soon alerts)';
COMMENT ON COLUMN tracking_containers.completion_notification_sent IS 'Flag indicating if 100% completion notification was sent';
COMMENT ON COLUMN tracking_containers.tracking_number_type IS 'Detected type of tracking number (Equipment, Booking, or B/L reference)';
COMMENT ON CONSTRAINT check_eta_dates_relaxed ON tracking_containers IS 'Relaxed constraint to allow historical test data while maintaining data integrity';
COMMENT ON INDEX tracking_containers_tracking_number_unique IS 'Ensures tracking_number uniqueness only for active (non-deleted) records';

-- =====================================================
-- TABLE: tracking_locations (many-to-many)
-- =====================================================
CREATE TABLE tracking_locations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tracking_id UUID NOT NULL,
    location_id UUID NOT NULL,
    is_primary BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT fk_tracking_location_tracking FOREIGN KEY (tracking_id) 
        REFERENCES tracking_containers(id) ON DELETE CASCADE,
    CONSTRAINT fk_tracking_location_location FOREIGN KEY (location_id) 
        REFERENCES locations(id) ON DELETE CASCADE,
    CONSTRAINT uk_tracking_location UNIQUE (tracking_id, location_id)
);

CREATE INDEX idx_tracking_locations_tracking ON tracking_locations(tracking_id);
CREATE INDEX idx_tracking_locations_location ON tracking_locations(location_id);
CREATE INDEX idx_tracking_locations_primary ON tracking_locations(is_primary);

COMMENT ON TABLE tracking_locations IS 'Many-to-many: tracking containers ↔ locations for access control';

-- =====================================================
-- TABLE: tracking_events
-- =====================================================
CREATE TABLE tracking_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tracking_id UUID NOT NULL,
    event_type event_type NOT NULL,
    event_timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
    description TEXT NOT NULL,
    location_name VARCHAR(200),
    vessel_name VARCHAR(200),
    voyage_number VARCHAR(50),
    carrier_raw_data JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT fk_tracking_event_tracking FOREIGN KEY (tracking_id) 
        REFERENCES tracking_containers(id) ON DELETE CASCADE
);

CREATE INDEX idx_tracking_events_tracking ON tracking_events(tracking_id);
CREATE INDEX idx_tracking_events_timestamp ON tracking_events(event_timestamp DESC);
CREATE INDEX idx_tracking_events_type ON tracking_events(event_type);

COMMENT ON TABLE tracking_events IS 'Timeline of events for each tracking';

-- =====================================================
-- TABLE: tracking_alerts
-- =====================================================
CREATE TABLE tracking_alerts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tracking_id UUID NOT NULL,
    alert_type alert_type NOT NULL,
    severity alert_severity NOT NULL,
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    impact TEXT,
    resolved BOOLEAN NOT NULL DEFAULT FALSE,
    resolved_at TIMESTAMP WITH TIME ZONE,
    resolved_by UUID,
    days_until_arrival INTEGER,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT fk_tracking_alert_tracking FOREIGN KEY (tracking_id) 
        REFERENCES tracking_containers(id) ON DELETE CASCADE,
    CONSTRAINT fk_tracking_alert_resolved_by FOREIGN KEY (resolved_by) 
        REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX idx_tracking_alerts_tracking ON tracking_alerts(tracking_id);
CREATE INDEX idx_tracking_alerts_resolved ON tracking_alerts(resolved) WHERE NOT resolved;
CREATE INDEX idx_tracking_alerts_severity ON tracking_alerts(severity);
CREATE INDEX idx_tracking_alerts_created_at ON tracking_alerts(created_at DESC);

COMMENT ON TABLE tracking_alerts IS 'Alerts and anomalies detected for trackings';
COMMENT ON COLUMN tracking_alerts.days_until_arrival IS 'Giorni rimanenti fino all''arrivo stimato al momento della creazione dell''alert';

-- =====================================================
-- TABLE: user_alert_reads
-- =====================================================
CREATE TABLE user_alert_reads (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL,
    alert_id UUID NOT NULL,
    read_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT fk_user_alert_read_user FOREIGN KEY (user_id) 
        REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_user_alert_read_alert FOREIGN KEY (alert_id) 
        REFERENCES tracking_alerts(id) ON DELETE CASCADE,
    CONSTRAINT uk_user_alert_read UNIQUE (user_id, alert_id)
);

CREATE INDEX idx_user_alert_reads_user ON user_alert_reads(user_id);
CREATE INDEX idx_user_alert_reads_alert ON user_alert_reads(alert_id);

COMMENT ON TABLE user_alert_reads IS 'Track which users have read which alerts';

-- =====================================================
-- TABLE: polling_history
-- =====================================================
CREATE TABLE polling_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tracking_id UUID NOT NULL,
    poll_timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    success BOOLEAN NOT NULL,
    response_time_ms INTEGER,
    changes_detected BOOLEAN NOT NULL DEFAULT FALSE,
    error_message TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT fk_polling_history_tracking FOREIGN KEY (tracking_id) 
        REFERENCES tracking_containers(id) ON DELETE CASCADE
);

CREATE INDEX idx_polling_history_tracking ON polling_history(tracking_id);
CREATE INDEX idx_polling_history_timestamp ON polling_history(poll_timestamp DESC);
CREATE INDEX idx_polling_history_success ON polling_history(success);

COMMENT ON TABLE polling_history IS 'Audit trail of polling attempts';
COMMENT ON COLUMN polling_history.response_time_ms IS 'Tempo di risposta dell''API in millisecondi (NULL se fallito)';
COMMENT ON COLUMN polling_history.changes_detected IS 'TRUE se il polling ha rilevato cambiamenti nello stato del container';

-- =====================================================
-- FUNCTIONS & TRIGGERS
-- =====================================================

-- Function: Update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers
CREATE TRIGGER trigger_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_locations_updated_at
    BEFORE UPDATE ON locations
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_carriers_updated_at
    BEFORE UPDATE ON carriers
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_tracking_containers_updated_at
    BEFORE UPDATE ON tracking_containers
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_geo_locations_updated_at
    BEFORE UPDATE ON geo_locations
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- SEED DATA
-- =====================================================

-- Default Admin User
-- Password: Admin@sm2026!1 (hash bcrypt)
INSERT INTO users (
    id,
    first_name,
    last_name,
    email,
    password_hash,
    role,
    status,
    primary_location_id,
    language,
    permissions,
    created_at,
    created_by
) VALUES (
    'a0000000-0000-0000-0000-000000000001',
    'System',
    'Administrator',
    'admin@sm.com',
    '$2a$12$WfqMSNGkySQFHjk12p.iJ.re1T.8WNtKz./xI.893u5NkYgmZVe2m',
    'ADMIN',
    'ACTIVE',
    (SELECT id FROM locations WHERE code = 'ITALY'),
    'EN',
    '{
        "users": {"view": true, "create": true, "edit": true, "delete": true},
        "orders": {"view": true, "create": true, "edit": true, "delete": true},
        "track_container": {"view": true, "create": true, "edit": true, "delete": true},
        "dashboard": {"view": true, "create": true, "edit": true, "delete": true},
        "clients": {"view": true, "create": true, "edit": true, "delete": true},
        "products": {"view": true, "create": true, "edit": true, "delete": true},
        "profile": {"view": true, "create": true, "edit": true, "delete": true},
        "bills": {"view": true, "create": true, "edit": true, "delete": true}
    }'::jsonb,
    CURRENT_TIMESTAMP,
    NULL
);

-- Assign all locations to admin
INSERT INTO user_locations (user_id, location_id, is_primary)
SELECT 
    'a0000000-0000-0000-0000-000000000001',
    id,
    code = 'ITALY'
FROM locations;

-- Default Carriers
INSERT INTO carriers (code, name, api_enabled, logo_url, is_active) VALUES
('MAEU', 'Maersk', TRUE, '/assets/images/carriers/maersk2.png', TRUE),
('MSCU', 'MSC', TRUE, '/assets/images/carriers/msc1.png', TRUE),
('CMAU', 'CMA CGM', TRUE, '/assets/images/carriers/cma-cgm2.png', TRUE),
('COSU', 'COSCO', FALSE, '/assets/images/carriers/cosco1.png', TRUE),
('HLCU', 'Hapag-Lloyd', TRUE, '/assets/images/carriers/hapag-lloyd2.png', TRUE);