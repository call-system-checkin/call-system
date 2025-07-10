import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Room } from '../../rooms/schema/room.schema';

@Injectable()
export class RoomAccessGuard implements CanActivate {
  constructor(
    @InjectModel(Room.name) private roomModel: Model<Room>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;
    const roomId = request.params.roomId || request.body.roomId;

    if (!roomId) {
      throw new ForbiddenException('Room ID is required');
    }

    const room = await this.roomModel.findById(roomId);
    if (!room) {
      throw new NotFoundException('Room not found');
    }

    const hasAccess = this.checkRoomAccess(user, room);
    if (!hasAccess) {
      throw new ForbiddenException('Access denied to this room');
    }

    request.room = room;
    return true;
  }

  private checkRoomAccess(user: any, room: Room): boolean {
    if (user.role === 'guest') {
      return room.guestId.toString() === user.sub;
    }

    if (user.role === 'operator') {
      return room.operatorId?.toString() === user.sub || room.status === 'waiting';
    }

    if (user.role === 'admin') {
      return true;
    }

    return false;
  }
}