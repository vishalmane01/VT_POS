import { Controller, Get, Post, Param, Res, UseGuards } from '@nestjs/common';
import { BackupService } from './backup.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Response } from 'express';

@Controller('backup')
@UseGuards(JwtAuthGuard)
export class BackupController {
  constructor(private readonly backupService: BackupService) {}

  @Get('list')
  async listBackups() {
    return this.backupService.listBackups();
  }

  @Post('create')
  async createBackup() {
    return this.backupService.createManualBackup();
  }

  @Get('download/:filename')
  async downloadBackup(@Param('filename') filename: string, @Res() res: Response) {
    const filePath = this.backupService.getBackupFilePath(filename);
    return res.download(filePath);
  }
}
