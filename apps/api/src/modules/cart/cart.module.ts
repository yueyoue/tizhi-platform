import { Module } from '@nestjs/common';

import { PrismaService } from '../../common/prisma.service';
import { AuthModule } from '../auth/auth.module';
import { CartController } from './cart.controller';
import { CartService } from './cart.service';

/** 购物车（T3.3）：登录态复用 AuthModule 的 AccessTokenGuard */
@Module({
  imports: [AuthModule],
  controllers: [CartController],
  providers: [PrismaService, CartService],
})
export class CartModule {}
