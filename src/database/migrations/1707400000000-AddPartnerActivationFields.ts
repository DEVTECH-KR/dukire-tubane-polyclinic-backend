import { MigrationInterface, QueryRunner, TableColumn, TableForeignKey } from 'typeorm';

/**
 * Migration: Add partner activation fields to partnership_applications
 * 
 * This migration adds:
 * - partner_id: Links an activated application to its Partner record
 * - activated_at: Timestamp when the application was activated
 */
export class AddPartnerActivationFields1707400000000 implements MigrationInterface {
  name = 'AddPartnerActivationFields1707400000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('partnership_applications');
    
    // Add partner_id column if it doesn't exist
    const hasPartnerId = table?.findColumnByName('partner_id');
    if (!hasPartnerId) {
      await queryRunner.addColumn(
        'partnership_applications',
        new TableColumn({
          name: 'partner_id',
          type: 'uuid',
          isNullable: true,
        }),
      );
    }

    // Add activated_at column if it doesn't exist
    const hasActivatedAt = table?.findColumnByName('activated_at');
    if (!hasActivatedAt) {
      await queryRunner.addColumn(
        'partnership_applications',
        new TableColumn({
          name: 'activated_at',
          type: 'timestamp',
          isNullable: true,
        }),
      );
    }

    // Check if foreign key exists before creating
    const hasForeignKey = table?.foreignKeys.find(
      (fk) => fk.name === 'FK_partnership_applications_partner',
    );
    if (!hasForeignKey && !hasPartnerId) {
      await queryRunner.createForeignKey(
        'partnership_applications',
        new TableForeignKey({
          columnNames: ['partner_id'],
          referencedColumnNames: ['id'],
          referencedTableName: 'partners',
          onDelete: 'SET NULL',
          name: 'FK_partnership_applications_partner',
        }),
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('partnership_applications');
    
    // Drop foreign key if exists
    const hasForeignKey = table?.foreignKeys.find(
      (fk) => fk.name === 'FK_partnership_applications_partner',
    );
    if (hasForeignKey) {
      await queryRunner.dropForeignKey(
        'partnership_applications',
        'FK_partnership_applications_partner',
      );
    }

    // Drop columns if they exist
    const hasActivatedAt = table?.findColumnByName('activated_at');
    if (hasActivatedAt) {
      await queryRunner.dropColumn('partnership_applications', 'activated_at');
    }

    const hasPartnerId = table?.findColumnByName('partner_id');
    if (hasPartnerId) {
      await queryRunner.dropColumn('partnership_applications', 'partner_id');
    }
  }
}
