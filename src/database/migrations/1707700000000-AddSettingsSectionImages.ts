import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddSettingsSectionImages1707700000000 implements MigrationInterface {
  name = 'AddSettingsSectionImages1707700000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const columnExists = await queryRunner.query(`
      SELECT 1 FROM information_schema.columns 
      WHERE table_name = 'settings' AND column_name = 'section_images'
    `);

    if (columnExists.length === 0) {
      const defaultImages = JSON.stringify({
        heroMain: '/assets/img/health/staff-8.webp',
        aboutFacility: '/assets/img/health/facilities-6.webp',
        aboutConsultation: '/assets/img/health/consultation-3.webp',
        aboutSurgery: '/assets/img/health/surgery-2.webp',
        ctaBanner: '/assets/img/health/showcase-2.webp',
        aboutPageFacility: '/assets/img/health/facilities-3.webp',
        aboutPageStaff: '/assets/img/health/staff-12.webp',
        aboutPageConsultation: '/assets/img/health/consultation-4.webp',
      });

      await queryRunner.query(`
        ALTER TABLE "settings" ADD COLUMN "section_images" jsonb DEFAULT '${defaultImages.replace(/'/g, "''")}'
      `);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const columnExists = await queryRunner.query(`
      SELECT 1 FROM information_schema.columns 
      WHERE table_name = 'settings' AND column_name = 'section_images'
    `);

    if (columnExists.length > 0) {
      await queryRunner.query(`ALTER TABLE "settings" DROP COLUMN "section_images"`);
    }
  }
}
