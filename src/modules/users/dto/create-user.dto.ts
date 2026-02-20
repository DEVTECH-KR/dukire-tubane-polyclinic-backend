import {
  IsEmail,
  IsNotEmpty,
  IsString,
  MinLength,
  IsEnum,
  IsArray,
  IsOptional,
  IsBoolean,
  Matches,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AdminRole, Permission } from '@shared/enums';

/**
 * Create User DTO
 */
export class CreateUserDto {
  @ApiProperty({
    description: 'User email address',
    example: 'newuser@dukiretubane.bi',
  })
  @IsEmail({}, { message: 'Veuillez fournir une adresse email valide' })
  @IsNotEmpty({ message: 'L\'email est requis' })
  email: string;

  @ApiProperty({
    description: 'User password (min 8 chars)',
    example: 'SecurePass123!',
  })
  @IsString()
  @IsNotEmpty({ message: 'Le mot de passe est requis' })
  @MinLength(8, { message: 'Le mot de passe doit contenir au moins 8 caractères' })
  @Matches(
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
    {
      message:
        'Le mot de passe doit contenir au moins une majuscule, une minuscule, un chiffre et un caractère spécial',
    },
  )
  password: string;

  @ApiProperty({
    description: 'User first name',
    example: 'Jean',
  })
  @IsString()
  @IsNotEmpty({ message: 'Le prénom est requis' })
  firstName: string;

  @ApiProperty({
    description: 'User last name',
    example: 'Ndayisaba',
  })
  @IsString()
  @IsNotEmpty({ message: 'Le nom est requis' })
  lastName: string;

  @ApiProperty({
    description: 'User phone number',
    example: '+257 79 000 00 00',
  })
  @IsString()
  @IsNotEmpty({ message: 'Le numéro de téléphone est requis' })
  phone: string;

  @ApiPropertyOptional({
    description: 'User avatar URL',
    example: '/uploads/avatars/user.jpg',
  })
  @IsString()
  @IsOptional()
  avatar?: string;

  @ApiProperty({
    description: 'User role',
    enum: AdminRole,
    example: AdminRole.EDITOR,
  })
  @IsEnum(AdminRole, { message: 'Rôle invalide' })
  @IsNotEmpty({ message: 'Le rôle est requis' })
  role: AdminRole;

  @ApiPropertyOptional({
    description: 'User permissions',
    enum: Permission,
    isArray: true,
    example: ['news.view', 'news.create', 'news.edit'],
  })
  @IsArray()
  @IsEnum(Permission, { each: true, message: 'Permission invalide' })
  @IsOptional()
  permissions?: Permission[];

  @ApiPropertyOptional({
    description: 'Whether the user account is active',
    default: true,
  })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
