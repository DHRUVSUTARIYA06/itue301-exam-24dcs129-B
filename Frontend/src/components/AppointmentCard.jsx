import { useState } from 'react'
import { Ban, CalendarDays, Clock, Star, Stethoscope, Video } from 'lucide-react'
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
  rating,
  review,
  onCancel,
  onSubmitReview,
}) {
  const isVideo = visitType === 'video'
  const canCancel = status === 'booked'
  const canRate = status === 'completed' && (rating === null || rating === undefined)
  const hasRating = rating !== null && rating !== undefined

  const [showReviewForm, setShowReviewForm] = useState(false)
  const [selectedRating, setSelectedRating] = useState(5)
  const [reviewText, setReviewText] = useState('')
  const [submittingReview, setSubmittingReview] = useState(false)

  const handleReviewSubmit = async (event) => {
    event.preventDefault()
    if (!onSubmitReview) return
    setSubmittingReview(true)
    try {
      await onSubmitReview({ rating: selectedRating, review: reviewText })
      setShowReviewForm(false)
    } finally {
      setSubmittingReview(false)
    }
  }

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

      {hasRating && (
        <div className="submitted-review-box">
          <div className="submitted-review-head">
            <span className="submitted-review-label">Submitted Rating</span>
            <div className="star-row" aria-label={`Rated ${rating} out of 5`}>
              {[1, 2, 3, 4, 5].map((n) => (
                <Star
                  key={n}
                  size={14}
                  fill={n <= rating ? '#ea7a12' : 'none'}
                  color={n <= rating ? '#ea7a12' : '#c6bbb0'}
                />
              ))}
            </div>
          </div>
          {review && <p className="submitted-review-text">{review}</p>}
        </div>
      )}

      {canRate && showReviewForm && (
        <form className="review-form-box" onSubmit={handleReviewSubmit}>
          <p className="review-form-prompt">
            How was your experience with {doctorName}?
          </p>
          <div className="star-picker" role="group" aria-label="Select rating">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                className={`star-btn${n <= selectedRating ? ' active' : ''}`}
                onClick={() => setSelectedRating(n)}
                aria-label={`${n} star${n === 1 ? '' : 's'}`}
              >
                <Star
                  size={20}
                  fill={n <= selectedRating ? '#ea7a12' : 'none'}
                  color={n <= selectedRating ? '#ea7a12' : '#a0948a'}
                />
              </button>
            ))}
          </div>
          <textarea
            className="input review-textarea"
            rows={2}
            placeholder="Share your consultation feedback (optional)…"
            value={reviewText}
            onChange={(e) => setReviewText(e.target.value)}
          />
          <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setShowReviewForm(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={submittingReview}
            >
              {submittingReview ? 'Submitting…' : 'Submit Review'}
            </button>
          </div>
        </form>
      )}

      <div className="appt-foot">
        <div className="appt-fee">
          <span className="label">Total Fee</span>
          <div className="value">{formatCurrency(fee)}</div>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          {canRate && !showReviewForm && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setShowReviewForm(true)}
            >
              <Star size={14} />
              Rate Doctor
            </button>
          )}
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
      </div>
    </article>
  )
}
