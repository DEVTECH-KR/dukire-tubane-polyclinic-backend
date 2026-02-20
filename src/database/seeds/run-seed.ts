import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { dataSourceOptions } from '../data-source';
import { AdminRole, Permission } from '../../shared/enums';

async function seed() {
  console.log('Starting database seed...');

  const dataSource = new DataSource(dataSourceOptions);
  await dataSource.initialize();

  try {
    // Check if admin user exists
    const userRepository = dataSource.getRepository('admin_users');
    const existingAdmin = await userRepository.findOne({
      where: { email: 'gloriaswedi46@gmail.com' },
    });

    if (!existingAdmin) {
      console.log('Creating default admin user...');
      
      const passwordHash = await bcrypt.hash('admin123', 12);
      
      await userRepository.save({
        email: 'gloriaswedi46@gmail.com',
        passwordHash,
        firstName: 'Gloria',
        lastName: 'Swedi',
        role: AdminRole.SUPER_ADMIN,
        permissions: Object.values(Permission),
        isActive: true,
        twoFactorEnabled: false,
      });

      console.log('Default admin user created:');
      console.log('  Email: gloriaswedi46@gmail.com');
      console.log('  Password: admin123');
    } else {
      console.log('Admin user already exists, skipping...');
    }

    console.log('Seed completed successfully!');
  } catch (error) {
    console.error('Seed failed:', error);
  } finally {
    await dataSource.destroy();
  }
}

seed();
