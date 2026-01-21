import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Req } from '@nestjs/common';
import { RoomsService } from './rooms.service';
import { CreateRoomDto } from './dto/create-room.dto';
import { UpdateRoomDto } from './dto/update-room.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@UseGuards(JwtAuthGuard)
@Controller('rooms')
export class RoomsController {
  constructor(private readonly roomsService: RoomsService) {}

  @Post()
  create(@Req() req, @Body() createRoomDto: CreateRoomDto) {
    return this.roomsService.create(req.user.id, createRoomDto);
  }

  @Get()
  findAll() {
    return this.roomsService.findAll();
  }

  @Get('me')
  getMyRoom(@Req() req) {
    return this.roomsService.getRoomByUser(req.user.id)
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.roomsService.findOne(id);
  }

  @Post(':id/join')
  joinRoom(
    @Param('id') roomId: string,
    @Req() req,
  ) {
    return this.roomsService.join(roomId, req.user.id);
  }

  @Post(':id/leave')
  leaveRoom(
    @Param('id') roomId: string,
    @Req() req,
  ) {
    return this.roomsService.leave(roomId, req.user.id);
  }
}
