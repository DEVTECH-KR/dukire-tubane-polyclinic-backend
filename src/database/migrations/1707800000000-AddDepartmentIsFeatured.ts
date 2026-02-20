import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddDepartmentIsFeatured1707800000000 implements MigrationInterface {
  name = 'AddDepartmentIsFeatured1707800000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const columnExists = await queryRunner.query(`
      SELECT 1 FROM information_schema.columns 
      WHERE table_name = 'departments' AND column_name = 'is_featured'
    `);

    if (columnExists.length === 0) {
      // Add the column with default false
      await queryRunner.query(`
        ALTER TABLE "departments" ADD COLUMN "is_featured" boolean NOT NULL DEFAULT false
      `);

      // Mark all currently active departments as featured so existing
      // homepage content is preserved immediately after migration
      await queryRunner.query(`
        UPDATE "departments" SET "is_featured" = true WHERE "is_active" = true
      `);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const columnExists = await queryRunner.query(`
      SELECT 1 FROM information_schema.columns 
      WHERE table_name = 'departments' AND column_name = 'is_featured'
    `);

    if (columnExists.length > 0) {
      await queryRunner.query(`ALTER TABLE "departments" DROP COLUMN "is_featured"`);
    }
  }
}
