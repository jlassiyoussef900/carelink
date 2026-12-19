import { Controller, Get } from '@nestjs/common';
import { CurrentUser, type AuthUser } from '../common/current-user.js';
import { ActsFor } from '../family/acts-for.js';
import { WaitingRoomService } from './waiting-room.service.js';

@Controller('patients/me/waiting-room')
export class WaitingRoomController {
  constructor(private readonly waitingRoom: WaitingRoomService) {}

  /** Where the patient is in today's waiting rooms, with an estimate. */
  @Get()
  @ActsFor('appointments')
  mine(@CurrentUser('patient') user: AuthUser) {
    return this.waitingRoom.forPatient(user);
  }
}
