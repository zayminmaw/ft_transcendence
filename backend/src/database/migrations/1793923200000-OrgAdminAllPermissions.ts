import type { MigrationInterface, QueryRunner } from 'typeorm';

// Grants tenant administrators (org_admin) every tenant-scoped operational permission with scope 'all' so a company's
// administrator can view and manage every module in their own organization. Platform administration remains strictly
// separate via user_roles ('platform_admin') and cross-tenant isolation is unchanged.
const ADDED_PERMISSIONS: readonly string[] = [
  'clients.view',
  'clients.create',
  'clients.edit',
  'clients.delete',
  'clients.view_financials',
  'parcels.view',
  'parcels.create',
  'parcels.dispatch',
  'parcels.update_status',
  'parcels.mark_delivered',
  'parcels.override_fee',
  'staff.view',
  'staff.manage',
  'staff.view_payroll',
  'drivers.view',
  'drivers.manage',
  'drivers.view_compliance',
  'drivers.view_earnings',
  'assets.view',
  'assets.create',
  'assets.assign',
  'assets.log_maintenance',
  'billing.view',
  'billing.reconcile_cod',
  'billing.create_invoice',
  'billing.adjust_balance',
  'billing.export',
];

export class OrgAdminAllPermissions1793923200000 implements MigrationInterface {
  // MariaDB DDL commits implicitly. Create the rollback snapshot first, then transact the grant changes.
  transaction = false;

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TABLE IF NOT EXISTS migration_org_admin_permission_scopes (
      role_id INT UNSIGNED NOT NULL,
      permission_id INT UNSIGNED NOT NULL,
      prior_scope ENUM('all', 'assigned_only') NULL,
      PRIMARY KEY (role_id, permission_id)
    ) ENGINE=InnoDB`);
    await queryRunner.startTransaction();
    try {
      for (const permission of ADDED_PERMISSIONS) {
        // Keep the first snapshot on repeated up(): NULL means the grant did not exist before this migration.
        await queryRunner.query(
          `INSERT INTO migration_org_admin_permission_scopes (role_id, permission_id, prior_scope)
           SELECT r.id, p.id, rp.scope FROM roles r JOIN permissions p ON p.code = ?
           LEFT JOIN role_permissions rp ON rp.role_id = r.id AND rp.permission_id = p.id
           WHERE r.code = 'org_admin' AND NOT EXISTS (
             SELECT 1 FROM migration_org_admin_permission_scopes saved
             WHERE saved.role_id = r.id AND saved.permission_id = p.id
           )`,
          [permission],
        );
        await queryRunner.query(
          `INSERT INTO role_permissions (role_id, permission_id, scope)
           SELECT r.id, p.id, 'all' FROM roles r JOIN permissions p ON p.code = ?
           WHERE r.code = 'org_admin'
           ON DUPLICATE KEY UPDATE scope = 'all'`,
          [permission],
        );
      }
      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    }
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.startTransaction();
    try {
      await queryRunner.query(
        `DELETE rp FROM role_permissions rp
         JOIN migration_org_admin_permission_scopes saved
           ON saved.role_id = rp.role_id AND saved.permission_id = rp.permission_id
         WHERE saved.prior_scope IS NULL`,
      );
      await queryRunner.query(
        `INSERT INTO role_permissions (role_id, permission_id, scope)
         SELECT role_id, permission_id, prior_scope FROM migration_org_admin_permission_scopes
         WHERE prior_scope IS NOT NULL
         ON DUPLICATE KEY UPDATE scope = VALUES(scope)`,
      );
      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    }
    await queryRunner.query('DROP TABLE migration_org_admin_permission_scopes');
  }
}

