import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddPartnershipApplicationFields1707307200000 implements MigrationInterface {
  name = 'AddPartnershipApplicationFields1707307200000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add reference_number column
    await queryRunner.addColumn(
      'partnership_applications',
      new TableColumn({
        name: 'reference_number',
        type: 'varchar',
        isNullable: true, // Initially nullable for existing records
        isUnique: true,
      }),
    );

    // Add position column (contact person's role)
    await queryRunner.addColumn(
      'partnership_applications',
      new TableColumn({
        name: 'position',
        type: 'varchar',
        isNullable: true,
      }),
    );

    // Add address column
    await queryRunner.addColumn(
      'partnership_applications',
      new TableColumn({
        name: 'address',
        type: 'text',
        isNullable: true,
      }),
    );

    // Add country column
    await queryRunner.addColumn(
      'partnership_applications',
      new TableColumn({
        name: 'country',
        type: 'varchar',
        default: "'Burundi'",
      }),
    );

    // Add previous_collaborations column
    await queryRunner.addColumn(
      'partnership_applications',
      new TableColumn({
        name: 'previous_collaborations',
        type: 'text',
        isNullable: true,
      }),
    );

    // Add organization_size column
    await queryRunner.addColumn(
      'partnership_applications',
      new TableColumn({
        name: 'organization_size',
        type: 'varchar',
        isNullable: true,
      }),
    );

    // Add preferred_contact_method column
    await queryRunner.addColumn(
      'partnership_applications',
      new TableColumn({
        name: 'preferred_contact_method',
        type: 'varchar',
        default: "'email'",
      }),
    );

    // Add expected_start_date column
    await queryRunner.addColumn(
      'partnership_applications',
      new TableColumn({
        name: 'expected_start_date',
        type: 'date',
        isNullable: true,
      }),
    );

    // Add rejection_reason column
    await queryRunner.addColumn(
      'partnership_applications',
      new TableColumn({
        name: 'rejection_reason',
        type: 'varchar',
        isNullable: true,
      }),
    );

    // Add rejection_feedback column
    await queryRunner.addColumn(
      'partnership_applications',
      new TableColumn({
        name: 'rejection_feedback',
        type: 'text',
        isNullable: true,
      }),
    );

    // Generate reference numbers for existing records
    await queryRunner.query(`
      UPDATE partnership_applications 
      SET reference_number = 'PDT-' || EXTRACT(YEAR FROM created_at)::text || '-' || LPAD(id::text, 4, '0')
      WHERE reference_number IS NULL
    `);

    // Now make reference_number NOT NULL
    await queryRunner.changeColumn(
      'partnership_applications',
      'reference_number',
      new TableColumn({
        name: 'reference_number',
        type: 'varchar',
        isNullable: false,
        isUnique: true,
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumn('partnership_applications', 'rejection_feedback');
    await queryRunner.dropColumn('partnership_applications', 'rejection_reason');
    await queryRunner.dropColumn('partnership_applications', 'expected_start_date');
    await queryRunner.dropColumn('partnership_applications', 'preferred_contact_method');
    await queryRunner.dropColumn('partnership_applications', 'organization_size');
    await queryRunner.dropColumn('partnership_applications', 'previous_collaborations');
    await queryRunner.dropColumn('partnership_applications', 'country');
    await queryRunner.dropColumn('partnership_applications', 'address');
    await queryRunner.dropColumn('partnership_applications', 'position');
    await queryRunner.dropColumn('partnership_applications', 'reference_number');
  }
}
