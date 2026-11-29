import type { MigrationInterface, QueryRunner } from 'typeorm';

// Organization-scoped API keys for the Public API (/api/v1/*).
// Only the SHA-256 hash and a short display prefix are stored; raw keys are returned once at creation.
export class PublicApiKeys1794009600000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS api_keys (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        organization_id BIGINT UNSIGNED NOT NULL,
        created_by_user_id BIGINT UNSIGNED NOT NULL,
        name VARCHAR(128) NOT NULL,
        key_prefix VARCHAR(20) NOT NULL,
        key_hash CHAR(64) NOT NULL,
        scopes JSON NOT NULL,
        rate_limit_per_minute INT UNSIGNED NOT NULL DEFAULT 60,
        expires_at TIMESTAMP NULL DEFAULT NULL,
        last_used_at TIMESTAMP NULL DEFAULT NULL,
        revoked_at TIMESTAMP NULL DEFAULT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_api_keys_key_hash (key_hash),
        KEY idx_api_keys_org_created (organization_id, created_at),
        KEY idx_api_keys_created_by (created_by_user_id),
        CONSTRAINT fk_api_keys_org FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
        CONSTRAINT fk_api_keys_created_by FOREIGN KEY (created_by_user_id) REFERENCES users(id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE IF EXISTS api_keys');
  }
}

