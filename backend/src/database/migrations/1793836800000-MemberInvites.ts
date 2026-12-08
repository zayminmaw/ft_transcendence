import type { MigrationInterface, QueryRunner } from 'typeorm';

// Only the SHA-256 of the token is stored; the raw token is returned once, when the invite is created.
export class MemberInvites1793836800000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS member_invites (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        organization_id BIGINT UNSIGNED NOT NULL,
        role_id INT UNSIGNED NOT NULL,
        invited_by_user_id BIGINT UNSIGNED NOT NULL,
        email VARCHAR(191) NULL,
        token_hash CHAR(64) NOT NULL,
        expires_at TIMESTAMP NOT NULL,
        used_at TIMESTAMP NULL DEFAULT NULL,
        used_by_user_id BIGINT UNSIGNED NULL DEFAULT NULL,
        revoked_at TIMESTAMP NULL DEFAULT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_member_invites_token_hash (token_hash),
        KEY idx_member_invites_org_created (organization_id, created_at),
        KEY idx_member_invites_role (role_id),
        KEY idx_member_invites_invited_by (invited_by_user_id),
        KEY idx_member_invites_used_by (used_by_user_id),
        CONSTRAINT fk_member_invites_org FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
        CONSTRAINT fk_member_invites_role FOREIGN KEY (role_id) REFERENCES roles(id),
        CONSTRAINT fk_member_invites_invited_by FOREIGN KEY (invited_by_user_id) REFERENCES users(id),
        CONSTRAINT fk_member_invites_used_by FOREIGN KEY (used_by_user_id) REFERENCES users(id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE IF EXISTS member_invites');
  }
}

