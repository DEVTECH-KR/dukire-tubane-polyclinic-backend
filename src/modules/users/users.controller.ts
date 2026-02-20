import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';

import { UsersService } from './users.service';
import { CreateUserDto, UpdateUserDto, UpdateProfileDto, UserResponseDto, UserFilterDto } from './dto';
import { ChangePasswordDto } from '@modules/auth/dto/password.dto';
import { User } from '@modules/auth/entities/user.entity';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { PermissionsGuard } from '@common/guards/permissions.guard';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { Permissions } from '@common/decorators/permissions.decorator';
import { Permission } from '@shared/enums';
import { PaginatedResult } from '@shared/dto/pagination.dto';

@ApiTags('Users')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('admin/users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @Permissions(Permission.USERS_VIEW)
  @ApiOperation({ summary: 'Get all admin users with filtering' })
  @ApiResponse({
    status: 200,
    description: 'List of users',
  })
  async findAll(@Query() filters: UserFilterDto): Promise<PaginatedResult<UserResponseDto>> {
    return this.usersService.findAll(filters);
  }

  @Get('stats')
  @Permissions(Permission.USERS_VIEW)
  @ApiOperation({ summary: 'Get user statistics' })
  @ApiResponse({
    status: 200,
    description: 'User statistics',
  })
  async getStats(): Promise<{
    total: number;
    active: number;
    byRole: Record<string, number>;
  }> {
    return this.usersService.getStats();
  }

  @Get('profile')
  @ApiOperation({ summary: 'Get current user profile' })
  @ApiResponse({
    status: 200,
    description: 'Current user profile',
    type: UserResponseDto,
  })
  async getProfile(@CurrentUser() user: User): Promise<UserResponseDto> {
    return this.usersService.findById(user.id);
  }

  @Put('profile')
  @ApiOperation({ summary: 'Update current user profile' })
  @ApiResponse({
    status: 200,
    description: 'Profile updated',
    type: UserResponseDto,
  })
  async updateProfile(
    @CurrentUser() user: User,
    @Body() updateProfileDto: UpdateProfileDto,
  ): Promise<UserResponseDto> {
    return this.usersService.updateProfile(user.id, updateProfileDto);
  }

  @Put('profile/password')
  @ApiOperation({ summary: 'Change current user password' })
  @ApiResponse({
    status: 200,
    description: 'Password changed',
  })
  async changePassword(
    @CurrentUser() user: User,
    @Body() changePasswordDto: ChangePasswordDto,
  ): Promise<{ message: string }> {
    await this.usersService.changePassword(user.id, changePasswordDto);
    return { message: 'Mot de passe modifié avec succès' };
  }

  @Get(':id')
  @Permissions(Permission.USERS_VIEW)
  @ApiOperation({ summary: 'Get user by ID' })
  @ApiParam({ name: 'id', description: 'User UUID' })
  @ApiResponse({
    status: 200,
    description: 'User found',
    type: UserResponseDto,
  })
  @ApiResponse({ status: 404, description: 'User not found' })
  async findById(@Param('id', ParseUUIDPipe) id: string): Promise<UserResponseDto> {
    return this.usersService.findById(id);
  }

  @Post()
  @Permissions(Permission.USERS_CREATE)
  @ApiOperation({ summary: 'Create new admin user' })
  @ApiResponse({
    status: 201,
    description: 'User created',
    type: UserResponseDto,
  })
  @ApiResponse({ status: 409, description: 'Email already exists' })
  async create(
    @Body() createUserDto: CreateUserDto,
    @CurrentUser() user: User,
  ): Promise<UserResponseDto> {
    return this.usersService.create(createUserDto, user);
  }

  @Put(':id')
  @Permissions(Permission.USERS_EDIT)
  @ApiOperation({ summary: 'Update admin user' })
  @ApiParam({ name: 'id', description: 'User UUID' })
  @ApiResponse({
    status: 200,
    description: 'User updated',
    type: UserResponseDto,
  })
  @ApiResponse({ status: 404, description: 'User not found' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateUserDto: UpdateUserDto,
    @CurrentUser() user: User,
  ): Promise<UserResponseDto> {
    return this.usersService.update(id, updateUserDto, user);
  }

  @Delete(':id')
  @Permissions(Permission.USERS_DELETE)
  @ApiOperation({ summary: 'Delete admin user' })
  @ApiParam({ name: 'id', description: 'User UUID' })
  @ApiResponse({ status: 200, description: 'User deleted' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async delete(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: User,
  ): Promise<{ message: string }> {
    await this.usersService.delete(id, user);
    return { message: 'Utilisateur supprimé avec succès' };
  }

  @Post(':id/unlock')
  @Permissions(Permission.USERS_EDIT)
  @ApiOperation({ summary: 'Unlock a locked user account' })
  @ApiParam({ name: 'id', description: 'User UUID' })
  @ApiResponse({ status: 200, description: 'Account unlocked' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async unlockAccount(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<{ message: string }> {
    await this.usersService.unlockAccount(id);
    return { message: 'Compte utilisateur déverrouillé avec succès' };
  }

  @Post(':id/toggle-active')
  @Permissions(Permission.USERS_EDIT)
  @ApiOperation({ summary: 'Toggle user active status' })
  @ApiParam({ name: 'id', description: 'User UUID' })
  @ApiResponse({ status: 200, description: 'Status toggled', type: UserResponseDto })
  @ApiResponse({ status: 404, description: 'User not found' })
  async toggleActive(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() currentUser: User,
  ): Promise<UserResponseDto> {
    return this.usersService.toggleActive(id, currentUser);
  }
}
