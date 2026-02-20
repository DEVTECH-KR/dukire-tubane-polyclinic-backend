import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddSettingsAboutField1707600000000 implements MigrationInterface {
  name = 'AddSettingsAboutField1707600000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Check if the column already exists
    const columnExists = await queryRunner.query(`
      SELECT 1 FROM information_schema.columns 
      WHERE table_name = 'settings' AND column_name = 'about'
    `);

    if (columnExists.length === 0) {
      const defaultAbout = JSON.stringify({
        description: 'Polyclinique Dukire Tubane is a leading healthcare facility located in Carama, Gahahe, Burundi.',
        descriptionFr: 'La Polyclinique Dukire Tubane est un établissement de santé de référence situé à Carama, Gahahe au Burundi. Nous nous engageons à fournir des soins médicaux de qualité à travers l\'innovation, la compassion et un dévouement sans faille au bien-être de nos patients.',
        mission: 'To provide comprehensive, patient-centered healthcare combining medical excellence and genuine compassion.',
        missionFr: 'Fournir des soins de santé complets et centrés sur le patient, combinant excellence médicale et compassion genuine.',
        vision: 'To be the leading healthcare provider in our region, recognized for innovative treatments and exceptional outcomes.',
        visionFr: 'Être le prestataire de soins de santé de référence dans notre région, reconnu pour nos traitements innovants et nos résultats exceptionnels.',
        promise: 'Every patient will receive the highest quality care in a comfortable and caring environment.',
        promiseFr: 'Chaque patient recevra des soins de la plus haute qualité dans un environnement confortable et bienveillant.',
        highlightTitle: 'Patient-Centered Approach',
        highlightTitleFr: 'Approche Centrée sur le Patient',
        highlightText: 'Every treatment plan is carefully personalized to meet the individual needs of patients and their medical history.',
        highlightTextFr: 'Chaque plan de traitement est soigneusement personnalisé pour répondre aux besoins individuels des patients et à leur historique médical.',
        features: [
          'Advanced diagnostic technology',
          'Qualified and dedicated medical staff',
          'Comprehensive care programs',
          'Emergency services available',
        ],
        featuresFr: [
          'Technologie de diagnostic avancée',
          'Personnel médical qualifié et dévoué',
          'Programmes de soins complets',
          'Services d\'urgence disponibles',
        ],
      });

      await queryRunner.query(`
        ALTER TABLE "settings" ADD COLUMN "about" jsonb DEFAULT '${defaultAbout.replace(/'/g, "''")}'
      `);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const columnExists = await queryRunner.query(`
      SELECT 1 FROM information_schema.columns 
      WHERE table_name = 'settings' AND column_name = 'about'
    `);

    if (columnExists.length > 0) {
      await queryRunner.query(`ALTER TABLE "settings" DROP COLUMN "about"`);
    }
  }
}
