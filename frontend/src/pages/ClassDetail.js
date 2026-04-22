import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { classAPI, bookingAPI, reviewAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';

const stripePromise = loadStripe(process.env.REACT_APP_STRIPE_PUBLIC_KEY || 'pk_test_dummy');

const CheckoutForm = ({ bookingId, onSuccess }) => {
  const stripe = useStripe();
  const elements = useElements();
  const [error, setError] = useState('');
  const [processing, setProcessing] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!stripe || !elements) return;

    setProcessing(true);
    const { error: stripeError, paymentIntent } = await stripe.confirmPayment({
      elements,
      redirect: 'if_required',
    });

    if (stripeError) {
      setError(stripeError.message);
      setProcessing(false);
    } else if (paymentIntent && paymentIntent.status === 'succeeded') {
      try {
        await bookingAPI.confirmPayment({
          paymentIntentId: paymentIntent.id,
          bookingId: bookingId
        });
        onSuccess();
      } catch (err) {
        setError('Failed to confirm payment with the server.');
        setProcessing(false);
      }
    }
  };

  return (
    <form onSubmit={handleSubmit} style={styles.paymentForm}>
      <PaymentElement />
      {error && <div style={{ color: 'red', marginTop: '10px' }}>{error}</div>}
      <button disabled={!stripe || processing} style={styles.payButton}>
        {processing ? 'Processing...' : 'Pay Now'}
      </button>
    </form>
  );
};

const ClassDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [fitnessClass, setFitnessClass] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [bookingLoading, setBookingLoading] = useState(false);
  const [clientSecret, setClientSecret] = useState('');
  const [pendingBookingId, setPendingBookingId] = useState(null);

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

  const handleBookingInit = async () => {
    try {
      setBookingLoading(true);
      const response = await bookingAPI.createBooking({ classId: id });
      
      if (response.data.clientSecret === 'dummy_secret_mode') {
        await bookingAPI.confirmPayment({ paymentIntentId: 'dummy_success_id', bookingId: response.data.booking._id });
        alert('Booking created successfully! Dummy payment confirmed.');
        navigate('/my-bookings');
      } else {
        setClientSecret(response.data.clientSecret);
        setPendingBookingId(response.data.booking._id);
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Booking failed';
      setError(msg);
      alert(msg);
    } finally {
      setBookingLoading(false);
    }
  };

  const handlePaymentSuccess = () => {
    alert('Payment successful! Booking confirmed.');
    navigate('/my-bookings');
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

        {user && spotsAvailable > 0 && !clientSecret && (
          <button
            onClick={handleBookingInit}
            disabled={bookingLoading}
            style={styles.bookButton}
          >
            {bookingLoading ? 'Initializing...' : 'Book Class'}
          </button>
        )}

        {clientSecret && (
          <div style={styles.paymentSection}>
            <h3>Complete Payment</h3>
            <Elements stripe={stripePromise} options={{ clientSecret }}>
              <CheckoutForm bookingId={pendingBookingId} onSuccess={handlePaymentSuccess} />
            </Elements>
          </div>
        )}
      </div>

      {/* Reviews */}
      <div style={styles.reviewsSection}>
        <h2 style={styles.reviewsTitle}>Reviews from Clients</h2>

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
  paymentSection: {
    marginTop: '2rem',
    padding: '1.5rem',
    border: '1px solid #ddd',
    borderRadius: '8px',
    backgroundColor: '#fafafa',
  },
  paymentForm: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
    marginTop: '1rem',
  },
  payButton: {
    padding: '1rem',
    background: '#2196F3',
    color: '#fff',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '1rem',
    fontWeight: 'bold',
  },
};

export default ClassDetail;