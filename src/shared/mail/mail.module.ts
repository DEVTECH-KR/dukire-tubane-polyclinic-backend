import { Module, Global, forwardRef } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MailService } from './mail.service';
import { SettingsModule } from '../../modules/settings/settings.module';

@Global()
@Module({
  imports: [ConfigModule, forwardRef(() => SettingsModule)],
  providers: [MailService],
  exports: [MailService],
})
export class MailModule {}
