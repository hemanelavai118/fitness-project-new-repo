import React, { useState, useEffect } from 'react';
import { bookingAPI, reviewAPI, classAPI } from '../services/api';

const MyBookings = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reviewingBookingId, setReviewingBookingId] = useState(null);
  const [reviewData, setReviewData] = useState({ rating: 5, comment: '' });
  const [availableClasses, setAvailableClasses] = useState([]);
  const [reschedulingId, setReschedulingId] = useState(null);
  const [newClassId, setNewClassId] = useState('');

  useEffect(() => {
    fetchBookings();
    fetchClasses();
  }, []);

  const fetchClasses = async () => {
    try {
      const response = await classAPI.getClasses();
      setAvailableClasses(response.data);
    } catch (err) {
      console.error('Failed to fetch classes for rescheduling', err);
    }
  };

  const fetchBookings = async () => {
    try {
      setLoading(true);
      const response = await bookingAPI.getMyBookings();
      setBookings(response.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch bookings');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelBooking = async (bookingId) => {
    if (!window.confirm('Are you sure you want to cancel this booking?')) return;
    try {
      await bookingAPI.cancelBooking(bookingId);
      alert('Booking cancelled successfully');
      fetchBookings();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to cancel booking');
    }
  };

  const handleRescheduleBooking = async (e, bookingId) => {
    e.preventDefault();
    if (!newClassId) {
      alert('Please select a new class to reschedule.');
      return;
    }
    try {
      await bookingAPI.rescheduleBooking(bookingId, newClassId);
      alert('Booking rescheduled successfully');
      setReschedulingId(null);
      setNewClassId('');
      fetchBookings();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to reschedule booking');
    }
  };

  const handleReviewSubmit = async (e, booking) => {
    e.preventDefault();
    try {
      await reviewAPI.addReview({
        trainerId: booking.trainer._id,
        classId: booking.class._id,
        rating: reviewData.rating,
        comment: reviewData.comment,
      });

      alert('Review submitted successfully!');
      setReviewingBookingId(null);
      setReviewData({ rating: 5, comment: '' });
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to submit review');
    }
  };

  if (loading) return <div style={styles.container}>Loading bookings...</div>;

  return (
    <div style={styles.container}>
      <h1 style={styles.title}>My Bookings</h1>
      
      {error && <div style={styles.error}>{error}</div>}

      <div style={styles.bookingsList}>
        {bookings.length > 0 ? (
          bookings.map(booking => (
            <div key={booking._id} style={styles.bookingCard}>
              <h3 style={styles.cardTitle}>{booking.class?.title}</h3>
              <div style={styles.info}>
                <div><strong>Date:</strong> {new Date(booking.class?.scheduleDate).toLocaleDateString()}</div>
                <div><strong>Time:</strong> {booking.class?.startTime} - {booking.class?.endTime}</div>
                <div><strong>Trainer:</strong> {booking.trainer?.name}</div>
                <div><strong>Price:</strong> ${booking.class?.price}</div>
                <div>
                  <strong>Booking Status:</strong> 
                  <span style={getStatusStyle(booking.status)}>{booking.status}</span>
                </div>
                <div>
                  <strong>Payment Status:</strong>
                  <span style={getPaymentStatusStyle(booking.paymentStatus)}>{booking.paymentStatus}</span>
                </div>
              </div>

              <div style={styles.actions}>
                {booking.status !== 'cancelled' && booking.status !== 'completed' && (
                  <>
                    <button
                      onClick={() => handleCancelBooking(booking._id)}
                      style={{ ...styles.actionButton, backgroundColor: '#f44336' }}
                    >
                      Cancel Booking
                    </button>
                    <button
                      onClick={() => setReschedulingId(reschedulingId === booking._id ? null : booking._id)}
                      style={{ ...styles.actionButton, backgroundColor: '#2196F3' }}
                    >
                      {reschedulingId === booking._id ? 'Cancel Reschedule' : 'Reschedule'}
                    </button>
                  </>
                )}
                {booking.status === 'completed' && (
                  <button
                    onClick={() => setReviewingBookingId(reviewingBookingId === booking._id ? null : booking._id)}
                    style={{ ...styles.actionButton, backgroundColor: '#4CAF50' }}
                  >
                    {reviewingBookingId === booking._id ? 'Cancel Review' : 'Leave a Review'}
                  </button>
                )}
              </div>

              {reschedulingId === booking._id && (
                <form onSubmit={(e) => handleRescheduleBooking(e, booking._id)} style={styles.actionForm}>
                  <div style={styles.formGroup}>
                    <label>Select New Class:</label>
                    <select
                      value={newClassId}
                      onChange={(e) => setNewClassId(e.target.value)}
                      style={styles.input}
                      required
                    >
                      <option value="">-- Select a class --</option>
                      {availableClasses
                        .filter(c => c._id !== booking.class?._id && (c.enrolledUsers?.length || 0) < c.capacity)
                        .map(c => (
                          <option key={c._id} value={c._id}>
                            {c.title} - {new Date(c.scheduleDate).toLocaleDateString()} at {c.startTime}
                          </option>
                        ))}
                    </select>
                  </div>
                  <button type="submit" style={styles.submitButton}>Confirm Reschedule</button>
                </form>
              )}

              {reviewingBookingId === booking._id && (
                <form onSubmit={(e) => handleReviewSubmit(e, booking)} style={styles.actionForm}>
                  <div style={styles.formGroup}>
                    <label>Rating:</label>
                    <select
                      value={reviewData.rating}
                      onChange={(e) => setReviewData({ ...reviewData, rating: Number(e.target.value) })}
                      style={styles.input}
                    >
                      {[1, 2, 3, 4, 5].map((num) => (
                        <option key={num}>{num} Stars</option>
                      ))}
                    </select>
                  </div>

                  <div style={styles.formGroup}>
                    <label>Comment:</label>
                    <textarea
                      value={reviewData.comment}
                      onChange={(e) => setReviewData({ ...reviewData, comment: e.target.value })}
                      required
                      style={styles.textarea}
                    />
                  </div>

                  <button type="submit" style={styles.submitButton}>
                    Submit Review
                  </button>
                </form>
              )}
            </div>
          ))
        ) : (
          <p style={styles.noBookings}>No bookings yet</p>
        )}
      </div>
    </div>
  );
};

const getStatusStyle = (status) => {
  const colors = {
    reserved: '#FFC107',
    completed: '#4CAF50',
    cancelled: '#f44336',
  };
  return {
    display: 'inline-block',
    backgroundColor: colors[status] || '#999',
    color: '#fff',
    padding: '0.25rem 0.75rem',
    borderRadius: '4px',
    marginLeft: '0.5rem',
    fontSize: '0.9rem',
  };
};

const getPaymentStatusStyle = (status) => {
  const colors = {
    paid: '#4CAF50',
    success: '#4CAF50',
    pending: '#FFC107',
    failed: '#f44336',
  };
  return {
    display: 'inline-block',
    backgroundColor: colors[status] || '#999',
    color: '#fff',
    padding: '0.25rem 0.75rem',
    borderRadius: '4px',
    marginLeft: '0.5rem',
    fontSize: '0.9rem',
    fontWeight: 'bold',
  };
};

const styles = {
  container: {
    maxWidth: '1000px',
    margin: '2rem auto',
    padding: '0 2rem',
    minHeight: 'calc(100vh - 80px)',
  },
  title: {
    fontSize: '2.5rem',
    fontWeight: 'bold',
    color: '#333',
    marginBottom: '2rem',
  },
  cardTitle: {
    fontSize: '1.3rem',
    fontWeight: 'bold',
    color: '#333',
    marginBottom: '1rem',
  },
  error: {
    color: '#d32f2f',
    padding: '1rem',
    backgroundColor: '#ffebee',
    borderRadius: '4px',
    marginBottom: '1rem',
  },
  bookingsList: {
    marginTop: '2rem',
    display: 'grid',
    gap: '1rem',
  },
  bookingCard: {
    backgroundColor: '#fff',
    padding: '1.5rem',
    borderRadius: '8px',
    boxShadow: '0 2px 10px rgba(0, 0, 0, 0.1)',
  },
  info: {
    marginTop: '1rem',
    display: 'grid',
    gap: '0.75rem',
  },
  noBookings: {
    textAlign: 'center',
    padding: '2rem',
    color: '#999',
    fontSize: '1.1rem',
  },
  actions: {
    marginTop: '1.5rem',
    display: 'flex',
    gap: '0.5rem',
    flexWrap: 'wrap',
  },
  actionButton: {
    padding: '0.5rem 1rem',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '0.9rem',
    fontWeight: 'bold',
  },
  actionForm: {
    marginTop: '1rem',
    padding: '1rem',
    background: '#f9f9f9',
    borderRadius: '4px',
    border: '1px solid #eee',
  },
  formGroup: {
    marginBottom: '1rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  input: {
    padding: '0.5rem',
    borderRadius: '4px',
    border: '1px solid #ddd',
  },
  textarea: {
    padding: '0.5rem',
    borderRadius: '4px',
    border: '1px solid #ddd',
    minHeight: '80px',
  },
  submitButton: {
    padding: '0.5rem 1rem',
    background: '#2196F3',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
  },
};

export default MyBookings;
