import { Injectable, ConflictException, NotFoundException, BadRequestException } from '@nestjs/common';
import { CreateRoomDto } from './dto/create-room.dto';
import { PrismaService } from '../prisma.client';
import { RoomPhase } from 'generated/prisma/client';

@Injectable()
export class RoomsService {
  constructor(
    private prisma: PrismaService,
  ) {}

  async create(userId: string, createRoomDto: CreateRoomDto) {
    // Checking is user already in room
    const activeRoom = await this.prisma.roomPlayer.findFirst({
      where: {
        userId,
        room: {
          phase: { not: 'FINISHED' },
        },
      },
    });

    if (activeRoom) {
      throw new ConflictException('User already in a room');
    }

    return this.prisma.room.create({
      data: {
        name: createRoomDto.name,
        hostId: userId,
        phase: 'LOBBY',
        code: this.generateCode(),
        players: {
          create: {
            userId
          },
        },
      },
      include: {
        players: true,
      },
    });
  }

  findAll() {
    return this.prisma.room.findMany({
      where: { phase: 'LOBBY' },
      include: {
        players: {
          include: {
            user: {
              select: {
                id: true,
                nickname: true,
                avatar: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async join(roomId: string, userId: string) {
    const room = await this.prisma.room.findUnique({
      where: { id: roomId },
      include: { players: true },
    });

    if (!room) {
      throw new NotFoundException('Room not found');
    }

    if (room.phase !== 'LOBBY') {
      throw new BadRequestException('Game already started');
    }

    const alreadyInRoom = await this.prisma.roomPlayer.findFirst({
      where: {
        userId,
        room: {
          phase: { not: 'FINISHED' },
        },
      },
    });

    if (alreadyInRoom) {
      throw new ConflictException('User already in a room');
    }

    return this.prisma.roomPlayer.create({
      data: {
        roomId,
        userId,
      },
    });
  }

  async leave(roomId: string, userId: string) {
    const room = await this.prisma.room.findUnique({
      where: { id: roomId },
    });

    if (!room) {
      throw new NotFoundException();
    }

    if (room.hostId === userId) {
      await this.prisma.room.delete({
        where: { id: roomId },
      });
      return { deleted: true };
    }

    await this.prisma.roomPlayer.delete({
      where: {
        roomId_userId: {
          roomId,
          userId,
        },
      },
    });

    return { left: true };
  }


  findOne(id: string) {
    return this.prisma.room.findUnique({
      where: { id },
      include: {
        players: {
          include: {
            user: {
              select: {
                id: true,
                nickname: true,
                avatar: true,
              },
            },
          },
        },
      },
    });
  }

  remove(id: string) {
    return `This action removes a #${id} room`;
  }

  getRoomByUser(userId: string) {
    const activeRoomPlayer = this.prisma.roomPlayer.findFirst({
      where: {
        userId,
        room: {
          phase: { not: 'FINISHED' },
        },
      },
      include: {
        room: true,
      },
    });

    return activeRoomPlayer || { roomId: null };
  }

  private generateCode() {
    const code = Math.random().toString(36).substring(2, 8).toUpperCase();
    return code;
  }
}
