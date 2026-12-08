import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { Permission } from './permission.entity';
import { Role } from './role.entity';

// scope 'assigned_only' limits the permission to records assigned to the user (e.g. a driver's own parcels).
@Entity('role_permissions')
export class RolePermission {
  @PrimaryColumn({ name: 'role_id', type: 'int', unsigned: true })
  roleId!: number;

  @PrimaryColumn({ name: 'permission_id', type: 'int', unsigned: true })
  permissionId!: number;

  @Column({ type: 'enum', enum: ['all', 'assigned_only'], default: 'all' })
  scope!: 'all' | 'assigned_only';

  @ManyToOne(() => Role)
  @JoinColumn({ name: 'role_id' })
  role!: Role;

  @ManyToOne(() => Permission)
  @JoinColumn({ name: 'permission_id' })
  permission!: Permission;
}
