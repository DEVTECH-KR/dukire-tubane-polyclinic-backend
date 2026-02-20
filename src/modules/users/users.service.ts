import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Not } from 'typeorm';
import { plainToInstance } from 'class-transformer';
import * as bcrypt from 'bcrypt';

import { User } from '@modules/auth/entities/user.entity';
import { CreateUserDto, UpdateUserDto, UpdateProfileDto, UserResponseDto, UserFilterDto } from './dto';
import { AdminRole, AuditAction } from '@shared/enums';
import { PaginatedResult, createPaginatedResult } from '@shared/dto/pagination.dto';
import { ChangePasswordDto } from '@modules/auth/dto/password.dto';
import { AppExceptions } from '@common/exceptions/app.exception';
import { RedisService } from '@shared/redis/redis.service';
import { AuditService } from '@modules/audit/audit.service';

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly redisService: RedisService,
    private readonly auditService: AuditService,
  ) {}

  /**
   * Get all users with pagination and filtering
   */
  async findAll(filters: UserFilterDto): Promise<PaginatedResult<UserResponseDto>> {
    const queryBuilder = this.userRepository.createQueryBuilder('user');

    // Apply role filter
    if (filters.role) {
      queryBuilder.andWhere('user.role = :role', { role: filters.role });
    }

    // Apply status filter
    if (filters.status && filters.status !== 'all') {
      const isActive = filters.status === 'active';
      queryBuilder.andWhere('user.isActive = :isActive', { isActive });
    }

    // Apply search filter (search in firstName, lastName, email)
    if (filters.search) {
      const searchTerm = `%${filters.search.toLowerCase()}%`;
      queryBuilder.andWhere(
        '(LOWER(user.firstName) LIKE :search OR LOWER(user.lastName) LIKE :search OR LOWER(user.email) LIKE :search)',
        { search: searchTerm },
      );
    }

    // Apply sorting
    const sortField = filters.sortBy || 'createdAt';
    const sortOrder = (filters.sortOrder?.toUpperCase() as 'ASC' | 'DESC') || 'DESC';
    
    // Validate sort field to prevent SQL injection
    const allowedSortFields = ['createdAt', 'updatedAt', 'firstName', 'lastName', 'email', 'role', 'isActive', 'lastLogin'];
    if (allowedSortFields.includes(sortField)) {
      queryBuilder.orderBy(`user.${sortField}`, sortOrder);
    } else {
      queryBuilder.orderBy('user.createdAt', 'DESC');
    }

    // Get total count before pagination
    const total = await queryBuilder.getCount();

    // Apply pagination
    queryBuilder.skip(filters.skip).take(filters.take);

    // Execute query
    const users = await queryBuilder.getMany();

    const items = users.map((user) => plainToInstance(UserResponseDto, user));
    return createPaginatedResult(items, total, filters);
  }

  /**
   * Find user by ID
   */
  async findById(id: string): Promise<UserResponseDto> {
    const user = await this.userRepository.findOne({ where: { id } });
    
    if (!user) {
      throw new NotFoundException('Utilisateur non trouvé');
    }

    return plainToInstance(UserResponseDto, user);
  }

  /**
   * Find user entity by ID (internal use)
   */
  async findEntityById(id: string): Promise<User> {
    const user = await this.userRepository.findOne({ where: { id } });
    
    if (!user) {
      throw new NotFoundException('Utilisateur non trouvé');
    }

    return user;
  }

  /**
   * Create new user
   */
  async create(createUserDto: CreateUserDto, currentUser: User | null): Promise<UserResponseDto> {
    // Ensure currentUser is available (should always be true when guards are enabled)
    if (!currentUser) {
      throw AppExceptions.unauthorized();
    }

    // Check if email already exists
    const existingUser = await this.userRepository.findOne({
      where: { email: createUserDto.email.toLowerCase() },
    });

    if (existingUser) {
      throw new ConflictException('Un utilisateur avec cet email existe déjà');
    }

    // Only super_admin can create other super_admins
    if (createUserDto.role === AdminRole.SUPER_ADMIN && currentUser.role !== AdminRole.SUPER_ADMIN) {
      throw new ForbiddenException('Seul un super administrateur peut créer un autre super administrateur');
    }

    // Hash password explicitly
    const passwordHash = await bcrypt.hash(createUserDto.password, 12);

    // Create user
    const user = this.userRepository.create({
      email: createUserDto.email.toLowerCase(),
      phone: createUserDto.phone,
      passwordHash,
      firstName: createUserDto.firstName,
      lastName: createUserDto.lastName,
      avatar: createUserDto.avatar,
      role: createUserDto.role,
      permissions: createUserDto.permissions || [],
      isActive: createUserDto.isActive ?? true,
    });

    const savedUser = await this.userRepository.save(user);

    // Log user creation
    await this.auditService.log({
      user: currentUser,
      action: AuditAction.CREATE,
      resource: 'users',
      resourceId: savedUser.id,
      details: {
        email: savedUser.email,
        role: savedUser.role,
        name: savedUser.fullName,
      },
    });

    return plainToInstance(UserResponseDto, savedUser);
  }

  /**
   * Update user
   */
  async update(
    id: string,
    updateUserDto: UpdateUserDto,
    currentUser: User | null,
  ): Promise<UserResponseDto> {
    // Ensure currentUser is available (should always be true when guards are enabled)
    if (!currentUser) {
      throw AppExceptions.unauthorized();
    }

    const user = await this.findEntityById(id);

    // Prevent modification of super_admin by non-super_admin
    if (user.role === AdminRole.SUPER_ADMIN && currentUser.role !== AdminRole.SUPER_ADMIN) {
      throw new ForbiddenException('Vous ne pouvez pas modifier un super administrateur');
    }

    // Prevent role escalation
    if (updateUserDto.role === AdminRole.SUPER_ADMIN && currentUser.role !== AdminRole.SUPER_ADMIN) {
      throw new ForbiddenException('Seul un super administrateur peut attribuer ce rôle');
    }

    // Check email uniqueness if being changed
    if (updateUserDto.email && updateUserDto.email.toLowerCase() !== user.email) {
      const existingUser = await this.userRepository.findOne({
        where: { email: updateUserDto.email.toLowerCase(), id: Not(id) },
      });

      if (existingUser) {
        throw new ConflictException('Un utilisateur avec cet email existe déjà');
      }
    }

    // Update fields (exclude password from spread)
    const { password, ...updateData } = updateUserDto;
    Object.assign(user, {
      ...updateData,
      email: updateUserDto.email ? updateUserDto.email.toLowerCase() : user.email,
    });

    // Handle password update - hash explicitly
    if (password) {
      user.passwordHash = await bcrypt.hash(password, 12);
      user.passwordChangedAt = new Date();
    }

    const savedUser = await this.userRepository.save(user);

    // Log user update
    await this.auditService.log({
      user: currentUser,
      action: AuditAction.UPDATE,
      resource: 'users',
      resourceId: savedUser.id,
      details: {
        email: savedUser.email,
        changedFields: Object.keys(updateData),
        passwordChanged: !!password,
      },
    });

    return plainToInstance(UserResponseDto, savedUser);
  }

  /**
   * Delete user
   */
  async delete(id: string, currentUser: User | null): Promise<void> {
    // Ensure currentUser is available (should always be true when guards are enabled)
    if (!currentUser) {
      throw AppExceptions.unauthorized();
    }

    const user = await this.findEntityById(id);

    // Prevent self-deletion
    if (user.id === currentUser.id) {
      throw new ForbiddenException('Vous ne pouvez pas supprimer votre propre compte');
    }

    // Prevent deletion of super_admin by non-super_admin
    if (user.role === AdminRole.SUPER_ADMIN && currentUser.role !== AdminRole.SUPER_ADMIN) {
      throw new ForbiddenException('Vous ne pouvez pas supprimer un super administrateur');
    }

    const deletedUserInfo = {
      id: user.id,
      email: user.email,
      name: user.fullName,
      role: user.role,
    };

    await this.userRepository.remove(user);

    // Log user deletion
    await this.auditService.log({
      user: currentUser,
      action: AuditAction.DELETE,
      resource: 'users',
      resourceId: deletedUserInfo.id,
      details: deletedUserInfo,
    });
  }

  /**
   * Update own profile
   */
  async updateProfile(userId: string, updateProfileDto: UpdateProfileDto): Promise<UserResponseDto> {
    const user = await this.findEntityById(userId);

    Object.assign(user, updateProfileDto);

    const savedUser = await this.userRepository.save(user);
    return plainToInstance(UserResponseDto, savedUser);
  }

  /**
   * Change own password
   */
  async changePassword(userId: string, changePasswordDto: ChangePasswordDto): Promise<void> {
    const { currentPassword, newPassword, confirmPassword } = changePasswordDto;

    if (newPassword !== confirmPassword) {
      throw new BadRequestException('Les mots de passe ne correspondent pas');
    }

    const user = await this.findEntityById(userId);

    // Verify current password
    const isCurrentPasswordValid = await user.validatePassword(currentPassword);
    if (!isCurrentPasswordValid) {
      throw new BadRequestException('Mot de passe actuel incorrect');
    }

    // Update password - hash explicitly
    user.passwordHash = await bcrypt.hash(newPassword, 12);
    user.passwordChangedAt = new Date();
    await this.userRepository.save(user);
  }

  /**
   * Get user statistics
   */
  async getStats(): Promise<{
    total: number;
    active: number;
    byRole: Record<string, number>;
  }> {
    const [total, active] = await Promise.all([
      this.userRepository.count(),
      this.userRepository.count({ where: { isActive: true } }),
    ]);

    // Count by role
    const roleStats = await this.userRepository
      .createQueryBuilder('user')
      .select('user.role', 'role')
      .addSelect('COUNT(*)', 'count')
      .groupBy('user.role')
      .getRawMany();

    const byRole: Record<string, number> = {};
    roleStats.forEach((stat) => {
      byRole[stat.role] = parseInt(stat.count);
    });

    return { total, active, byRole };
  }

  /**
   * Unlock a user account (clear rate limiting)
   */
  async unlockAccount(userId: string): Promise<void> {
    const user = await this.findEntityById(userId);
    
    // Clear login rate limiting from Redis
    const emailKey = `login_attempts:email:${user.email.toLowerCase()}`;
    await this.redisService.del(emailKey);
    
    this.logger.log(`Account unlocked for user: ${user.email}`);
  }

  /**
   * Toggle user active status
   */
  async toggleActive(userId: string, currentUser: User): Promise<UserResponseDto> {
    const user = await this.findEntityById(userId);

    // Prevent super_admin from being deactivated by non-super_admin
    if (user.role === AdminRole.SUPER_ADMIN && currentUser.role !== AdminRole.SUPER_ADMIN) {
      throw new ForbiddenException('Seul un super administrateur peut modifier un autre super administrateur');
    }

    // Prevent self-deactivation
    if (user.id === currentUser.id) {
      throw new ForbiddenException('Vous ne pouvez pas désactiver votre propre compte');
    }

    user.isActive = !user.isActive;
    const savedUser = await this.userRepository.save(user);

    this.logger.log(`User ${user.email} ${user.isActive ? 'activated' : 'deactivated'}`);

    return plainToInstance(UserResponseDto, savedUser);
  }
}
