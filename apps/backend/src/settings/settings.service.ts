import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SettingsService {
  constructor(private prisma: PrismaService) { }

  async getSettings() {
    let settings = await this.prisma.systemSettings.findUnique({
      where: { id: 'default' },
    });

    if (!settings) {
      settings = await this.prisma.systemSettings.create({
        data: {
          id: 'default',
          shopName: 'Vaibhav Traders, Kashil',
          shopAddress: 'Sadguru Nivas, Near ST Stand, Pal Road, Kashil 415519',
          shopMobile: '+91 9657982117',
          shopEmail: 'contact@vaibhavtraders.com',
          gstin: '27ABCDE1234F1Z5',
          currency: 'INR',
          thermalPaperSize: '80mm',
          termsAndConditions: '1. Goods once sold will not be accepted without tax receipt.\n2. Subject to Kolhapur jurisdiction.',
        },
      });
    }

    return { success: true, settings };
  }

  async updateSettings(data: any) {
    let settings = await this.prisma.systemSettings.findUnique({
      where: { id: 'default' },
    });

    const updateData: any = {};
    if (data.shopName !== undefined) updateData.shopName = data.shopName.trim();
    if (data.shopAddress !== undefined) updateData.shopAddress = data.shopAddress.trim();
    if (data.shopMobile !== undefined) updateData.shopMobile = data.shopMobile.trim();
    if (data.shopEmail !== undefined) updateData.shopEmail = data.shopEmail.trim();
    if (data.gstin !== undefined) updateData.gstin = data.gstin.trim().toUpperCase();
    if (data.thermalPaperSize !== undefined) updateData.thermalPaperSize = data.thermalPaperSize;
    if (data.termsAndConditions !== undefined) updateData.termsAndConditions = data.termsAndConditions;

    if (!settings) {
      settings = await this.prisma.systemSettings.create({
        data: {
          id: 'default',
          shopName: updateData.shopName || 'Vaibhav Traders, Kashil',
          shopAddress: updateData.shopAddress || 'Sadguru Nivas, Near ST Stand, Pal Road, Kashil 415519',
          shopMobile: updateData.shopMobile || '+91 9657982117',
          shopEmail: updateData.shopEmail || 'contact@vaibhavtraders.com',
          gstin: updateData.gstin || '27ABCDE1234F1Z5',
          currency: 'INR',
          thermalPaperSize: updateData.thermalPaperSize || '80mm',
          termsAndConditions: updateData.termsAndConditions || '1. Goods once sold will not be accepted without tax receipt.\n2. Subject to Kolhapur jurisdiction.',
        },
      });
    } else {
      settings = await this.prisma.systemSettings.update({
        where: { id: 'default' },
        data: updateData,
      });
    }

    return { success: true, message: 'Shop settings updated successfully', settings };
  }
}
