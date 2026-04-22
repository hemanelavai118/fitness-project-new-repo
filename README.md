# Online Personalized Fitness Class Booking Platform

## 🏋️‍♂️ Overview
The **Online Personalized Fitness Class Booking Platform** is a full-stack MERN web application designed to connect users with expert fitness trainers. It allows users to browse personalized fitness classes, view trainer profiles, book sessions seamlessly, receive personalized recommendations, provide feedback, and make secure payments.

## ✨ Features

- **User Authentication:** Secure registration and login using JWT.
- **Class Scheduling & Browsing:** View available fitness classes with details on duration, intensity, and focus.
- **Trainer Profiles:** Explore detailed profiles of fitness trainers, their specialties, and experience.
- **Booking Management:** Users can book classes and view their booking history on the "My Bookings" screen.
- **Recommendations:** Personalized class recommendations based on user preferences.
- **Feedback System:** Users can provide feedback for classes they have attended.
- **Secure Payment Processing:** Integrated Stripe payment gateway for seamless class booking transactions.

## 🛠️ Technology Stack

- **Frontend:**
  - React.js (React Router DOM)
  - Axios for API requests
  - Stripe React Elements (`@stripe/react-stripe-js`) for payments

- **Backend:**
  - Node.js & Express.js
  - MongoDB (Mongoose) for database management
  - JSON Web Tokens (JWT) for authentication
  - Bcrypt.js for password hashing
  - Stripe Node.js SDK for secure payment processing
  - Nodemailer for email notifications

## 🚀 Getting Started

### Prerequisites

Ensure you have the following installed:
- Node.js (v14 or higher)
- MongoDB

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/nelavaihema/fitness-project.git
   cd fitness-project
   ```

2. **Backend Setup**
   ```bash
   cd backend
   npm install
   ```
   Create a `.env` file in the `backend` directory and add your environment variables:
   ```env
   PORT=5000
   MONGODB_URI=your_mongodb_connection_string
   JWT_SECRET=your_jwt_secret
   STRIPE_SECRET_KEY=your_stripe_secret_key
   ```
   Start the backend server:
   ```bash
   npm run dev
   ```

3. **Frontend Setup**
   ```bash
   cd ../frontend
   npm install
   ```
   Create a `.env` file in the `frontend` directory and add your Stripe publishable key:
   ```env
   REACT_APP_STRIPE_PUBLISHABLE_KEY=your_stripe_publishable_key
   REACT_APP_API_URL=http://localhost:5000/api
   ```
   Start the frontend application:
   ```bash
   npm start
   ```

## 🌐 Deployment

The application is configured to be deployed using modern hosting platforms:
- **Frontend:** Deployed on Netlify
- **Backend:** Deployed on Render (Serverless HTTP configured)

## 🤝 Contributing

Contributions, issues, and feature requests are welcome! Feel free to check the issues page.

## 📝 License

This project is open-source and available under the MIT License.
