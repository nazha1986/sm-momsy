package com.sm.oms.config;

import org.hibernate.dialect.DatabaseVersion;
import org.hibernate.dialect.PostgreSQLDialect;

/**
 * Custom PostgreSQL Dialect to handle custom enum types
 */
public class CustomPostgreSQLDialect extends PostgreSQLDialect {

    public CustomPostgreSQLDialect() {
        super(DatabaseVersion.make(16, 0));
    }

    @Override
    protected String castType(int sqlTypeCode) {
        // Forza il cast a VARCHAR per gli enum
        switch (sqlTypeCode) {
            case java.sql.Types.VARCHAR:
                return "varchar";
            default:
                return super.castType(sqlTypeCode);
        }
    }
}