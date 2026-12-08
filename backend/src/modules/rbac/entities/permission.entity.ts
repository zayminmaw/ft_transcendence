import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

// Reference data: the codes are inserted by migrations (AuthReferenceData, ContactsPermission), not by the app.
@Entity('permissions')
export class Permission {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id!: number;

  @Column({ type: 'varchar', length: 64, unique: true })
  code!: string;

  @Column({ type: 'varchar', length: 64 })
  module!: string;

  @Column({ type: 'varchar', length: 255 })
  description!: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp' })
  createdAt!: Date;
}
