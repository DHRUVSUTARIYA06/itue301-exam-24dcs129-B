import { appointmentEvents } from '../events/appointmentEvents.js';

let isRegistered = false;

export function registerReminderListener() {
  if (isRegistered) return;
  isRegistered = true;

  appointmentEvents.on('appointment-booked', async (payload) => {
    try {
      const { appointmentNo, doctorName, date, timeSlot } = payload || {};
      console.log(
        `[REMINDER] start - ${new Date().toISOString()} (${appointmentNo} | ${doctorName} | ${date} ${timeSlot})`,
      );

      await new Promise((resolve) => setTimeout(resolve, 2000));

      console.log(
        `[REMINDER] done - ${new Date().toISOString()} (${appointmentNo})`,
      );
    } catch (err) {
      console.error('[REMINDER] error -', err?.message || err);
    }
  });
}
