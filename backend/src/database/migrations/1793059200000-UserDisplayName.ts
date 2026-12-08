import type { MigrationInterface, QueryRunner } from 'typeorm';

// The name people choose on their profile. NULL shows their username instead.
export class UserDisplayName1793059200000 implements MigrationInterface {
  // MariaDB DDL commits implicitly.
  transaction = false;

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE users ADD COLUMN display_name VARCHAR(64) NULL AFTER email');
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE users DROP COLUMN display_name');
  }
}
