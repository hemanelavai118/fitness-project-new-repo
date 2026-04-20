import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { classAPI, bookingAPI, reviewAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';

const ClassDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [fitnessClass, setFitnessClass] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [bookingLoading, setBookingLoading] = useState(false);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewData, setReviewData] = useState({ rating: 5, comment: '' });

  // ✅ FIXED using useCallback
  const fetchClassDetails = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const classResponse = await classAPI.getClassById(id);
      setFitnessClass(classResponse.data);

      if (classResponse.data.trainer?._id) {
        const reviewsResponse = await reviewAPI.getTrainerReviews(
          classResponse.data.trainer._id
        );
        setReviews(reviewsResponse.data);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch class details');
    } finally {
      setLoading(false);
    }
  }, [id]);

  // ✅ Correct dependency
  useEffect(() => {
    fetchClassDetails();
  }, [fetchClassDetails]);

  const handleBooking = async () => {
    try {
      setBookingLoading(true);

      await bookingAPI.createBooking({ classId: id });

      alert('Booking created successfully! Payment confirmed.');
      navigate('/my-bookings');
    } catch (err) {
      const msg = err.response?.data?.message || 'Booking failed';
      setError(msg);
      alert(msg);
    } finally {
      setBookingLoading(false);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    try {
      await reviewAPI.addReview({
        trainerId: fitnessClass.trainer._id,
        classId: id,
        rating: reviewData.rating,
        comment: reviewData.comment,
      });

      alert('Review submitted successfully!');
      setReviewData({ rating: 5, comment: '' });
      setShowReviewForm(false);

      fetchClassDetails(); // refresh
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to submit review');
    }
  };

  if (loading) return <div style={styles.container}>Loading...</div>;

  if (error)
    return (
      <div style={styles.container}>
        <div style={styles.error}>{error}</div>
      </div>
    );

  if (!fitnessClass)
    return <div style={styles.container}>Class not found</div>;

  const spotsAvailable =
    fitnessClass.capacity - fitnessClass.enrolledUsers.length;

  return (
    <div style={styles.container}>
      <div style={styles.detailsCard}>
        <h1>{fitnessClass.title}</h1>

        {fitnessClass.imageUrl && (
          <img
            src={fitnessClass.imageUrl}
            alt={fitnessClass.title}
            style={styles.classImage}
          />
        )}

        <p style={styles.description}>{fitnessClass.description}</p>

        <div style={styles.info}>
          <div style={styles.infoRow}>
            <strong>Type:</strong> <span>{fitnessClass.type}</span>
          </div>

          <div style={styles.infoRow}>
            <strong>Trainer:</strong>
            <span>{fitnessClass.trainer?.name}</span>
          </div>

          <div style={styles.infoRow}>
            <strong>Date:</strong>
            <span>
              {new Date(fitnessClass.scheduleDate).toLocaleDateString()}
            </span>
          </div>

          <div style={styles.infoRow}>
            <strong>Time:</strong>
            <span>
              {fitnessClass.startTime} - {fitnessClass.endTime}
            </span>
          </div>

          <div style={styles.infoRow}>
            <strong>Duration:</strong>
            <span>{fitnessClass.duration} minutes</span>
          </div>

          <div style={styles.infoRow}>
            <strong>Price:</strong>
            <span style={styles.price}>${fitnessClass.price}</span>
          </div>

          <div style={styles.infoRow}>
            <strong>Available Spots:</strong>
            <span>{spotsAvailable}</span>
          </div>
        </div>

        {user && spotsAvailable > 0 && (
          <button
            onClick={handleBooking}
            disabled={bookingLoading}
            style={styles.bookButton}
          >
            {bookingLoading ? 'Booking...' : 'Book Class'}
          </button>
        )}
      </div>

      {/* Reviews */}
      <div style={styles.reviewsSection}>
        <h2 style={styles.reviewsTitle}>Reviews from Clients</h2>

        {user?.role === 'user' && (
          <button
            onClick={() => setShowReviewForm(!showReviewForm)}
            style={styles.reviewButton}
          >
            {showReviewForm ? 'Cancel' : 'Leave a Review'}
          </button>
        )}

        {showReviewForm && (
          <form onSubmit={handleReviewSubmit} style={styles.reviewForm}>
            <div style={styles.formGroup}>
              <label>Rating:</label>
              <select
                value={reviewData.rating}
                onChange={(e) =>
                  setReviewData({
                    ...reviewData,
                    rating: Number(e.target.value),
                  })
                }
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
                onChange={(e) =>
                  setReviewData({
                    ...reviewData,
                    comment: e.target.value,
                  })
                }
                required
                style={styles.textarea}
              />
            </div>

            <button type="submit" style={styles.submitButton}>
              Submit Review
            </button>
          </form>
        )}

        <div style={styles.reviewsList}>
          {reviews.length > 0 ? (
            reviews.map((review) => (
              <div key={review._id} style={styles.reviewItem}>
                <div style={styles.reviewHeader}>
                  <strong>{review.user?.name}</strong>
                  <span style={styles.rating}>
                    {'⭐'.repeat(review.rating)}
                  </span>
                </div>

                <p>{review.comment}</p>

                {review.trainerResponse && (
                  <div style={styles.trainerResponse}>
                    <strong>Trainer Response:</strong>
                    <p>{review.trainerResponse}</p>
                  </div>
                )}
              </div>
            ))
          ) : (
            <p>No reviews yet</p>
          )}
        </div>
      </div>
    </div>
  );
};

const styles = {
  container: {
    maxWidth: '1000px',
    margin: '2rem auto',
    padding: '0 2rem',
  },
  detailsCard: {
    background: '#fff',
    padding: '2rem',
    borderRadius: '8px',
    marginBottom: '2rem',
  },
  classImage: {
    width: '100%',
    height: '300px',
    objectFit: 'cover',
    marginBottom: '1rem',
  },
  description: {
    color: '#666',
  },
  info: {
    display: 'grid',
    gap: '1rem',
  },
  infoRow: {
    display: 'flex',
    justifyContent: 'space-between',
  },
  price: {
    color: 'green',
    fontWeight: 'bold',
  },
  bookButton: {
    marginTop: '1rem',
    padding: '1rem',
    background: 'green',
    color: '#fff',
    border: 'none',
    width: '100%',
  },
  error: {
    color: 'red',
  },
  reviewsSection: {
    background: '#fff',
    padding: '2rem',
  },
  reviewsTitle: {
    fontSize: '1.5rem',
  },
  reviewButton: {
    margin: '1rem 0',
  },
  reviewForm: {
    marginBottom: '1rem',
  },
  formGroup: {
    marginBottom: '1rem',
  },
  input: {
    padding: '0.5rem',
  },
  textarea: {
    padding: '0.5rem',
  },
  submitButton: {
    background: 'green',
    color: '#fff',
    padding: '0.5rem 1rem',
  },
  reviewsList: {},
  reviewItem: {
    marginBottom: '1rem',
  },
  reviewHeader: {
    display: 'flex',
    justifyContent: 'space-between',
  },
  rating: {},
  trainerResponse: {
    background: '#eee',
    padding: '0.5rem',
  },
};

export default ClassDetail;