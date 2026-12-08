import { EventEmitter } from 'node:events';

class AppointmentEventEmitter extends EventEmitter {}

export const appointmentEvents = new AppointmentEventEmitter();
