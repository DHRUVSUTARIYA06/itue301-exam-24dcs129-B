import { Ban, CalendarDays, Clock, Stethoscope, Video } from 'lucide-react'
import {
  formatCurrency,
  formatDate,
  statusClass,
  statusLabel,
} from '../utils/appointments.js'

export default function AppointmentCard({
  id,
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) {
  const isVideo = visitType === 'video'
  const canCancel = status === 'booked'

  return (
    <article className="appointment-card fade-in">
      <div className="appt-top">
        <span className="appt-no">{appointmentNo}</span>
        <div className="appt-tags">
          {isVideo && (
            <span className="tag tag-video">
              <Video size={12} />
              Video
            </span>
          )}
          <span className={`badge ${statusClass(status)}`}>
            <span className="badge-dot" />
            {statusLabel(status)}
          </span>
        </div>
      </div>

      <div className="appt-doctor">
        <span className="appt-doctor-avatar">
          <Stethoscope size={22} />
        </span>
        <div>
          <div className="appt-doctor-name">{doctorName}</div>
          <div className="appt-doctor-sub">
            {isVideo ? 'Video consultation' : 'In-person consultation'}
          </div>
        </div>
      </div>

      <div className="appt-meta">
        <div className="appt-meta-item">
          <CalendarDays size={17} />
          <div>
            <span className="label">Date</span>
            <span className="value">{formatDate(date)}</span>
          </div>
        </div>
        <div className="appt-meta-item">
          <Clock size={17} />
          <div>
            <span className="label">Time</span>
            <span className="value">{timeSlot}</span>
          </div>
        </div>
      </div>

      <div className="appt-foot">
        <div className="appt-fee">
          <span className="label">Total Fee</span>
          <div className="value">{formatCurrency(fee)}</div>
        </div>
        {canCancel && (
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => onCancel?.(id || appointmentNo)}
          >
            <Ban size={14} />
            Cancel
          </button>
        )}
      </div>
    </article>
  )
}
