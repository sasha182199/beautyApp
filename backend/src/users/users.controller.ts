import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { randomUUID } from 'crypto';
import { existsSync, mkdirSync } from 'fs';
import { extname, join } from 'path';
import { diskStorage } from 'multer';
import type { Request } from 'express';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import type { AuthenticatedUser } from '../auth/types/authenticated-user.type';
import { UserRole } from '../generated/prisma/enums';
import { CreateMasterDto } from './dto/create-master.dto';
import { UpdateCurrentUserDto } from './dto/update-current-user.dto';
import { UpdateMasterDto } from './dto/update-master.dto';
import { UsersService } from './users.service';

const avatarUploadDirectory = join(process.cwd(), 'uploads', 'avatars');
const allowedAvatarMimeTypes = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);
const avatarExtensionByMimeType: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

type AvatarFile = {
  originalname: string;
  mimetype: string;
  filename: string;
};
type DestinationCallback = (error: Error | null, destination: string) => void;
type FilenameCallback = (error: Error | null, filename: string) => void;
type FileFilterCallback = (error: Error | null, acceptFile: boolean) => void;

@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  getMe(@CurrentUser() user: AuthenticatedUser) {
    return this.usersService.getMe(user);
  }

  @Patch('me')
  updateMe(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateCurrentUserDto,
  ) {
    return this.usersService.updateMe(user, dto);
  }

  @Get('masters')
  @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.MASTER)
  findMasters(@CurrentUser() user: AuthenticatedUser) {
    return this.usersService.findMasters(user);
  }

  @Post('masters')
  @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.MASTER)
  createMaster(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateMasterDto,
  ) {
    return this.usersService.createMaster(user, dto);
  }

  @Patch('masters/:id')
  @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.MASTER)
  updateMaster(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateMasterDto,
  ) {
    return this.usersService.updateMaster(user, id, dto);
  }

  @Delete('masters/:id')
  @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.MASTER)
  removeMaster(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.usersService.removeMaster(user, id);
  }

  @Post('me/avatar')
  @UseInterceptors(
    FileInterceptor('avatar', {
      // multer's diskStorage type is unavailable without @types/multer in this project.
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-call
      storage: diskStorage({
        destination: (
          _request: Request,
          _file: AvatarFile,
          callback: DestinationCallback,
        ) => {
          if (!existsSync(avatarUploadDirectory)) {
            mkdirSync(avatarUploadDirectory, { recursive: true });
          }

          callback(null, avatarUploadDirectory);
        },
        filename: (
          _request: Request,
          file: AvatarFile,
          callback: FilenameCallback,
        ) => {
          const fallbackExtension = extname(file.originalname).toLowerCase();
          const extension =
            avatarExtensionByMimeType[file.mimetype] || fallbackExtension;
          callback(null, `${randomUUID()}${extension}`);
        },
      }),
      limits: {
        fileSize: 2 * 1024 * 1024,
      },
      fileFilter: (
        _request: Request,
        file: AvatarFile,
        callback: FileFilterCallback,
      ) => {
        if (!allowedAvatarMimeTypes.has(file.mimetype)) {
          callback(
            new BadRequestException(
              'Only JPEG, PNG, and WebP images are allowed',
            ),
            false,
          );
          return;
        }

        callback(null, true);
      },
    }),
  )
  uploadAvatar(
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFile() file?: AvatarFile,
  ) {
    if (!file) {
      throw new BadRequestException('Avatar image is required');
    }

    return this.usersService.updateAvatar(
      user,
      `/uploads/avatars/${file.filename}`,
    );
  }
}
