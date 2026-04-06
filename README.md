# Goodwill Mining Company - Investor Portal

Strategic mineral resources and investor portal for responsible extraction and innovative logistics.

## Features

- **Investor Dashboard**: Real-time portfolio tracking and asset diversification visualization.
- **Asset Marketplace**: Securely invest in Gold, Lithium, Copper, Silver, and Platinum.
- **Transaction History**: Sortable and filterable history of all deposits, withdrawals, and trades.
- **Investment Goals**: Set and track financial objectives with real-time progress bars.
- **AI Strategic Advisor**: Gemini-powered market analysis and portfolio optimization insights.
- **Secure Deposits**: Integrated with Stripe for professional payment processing.
- **KYC Verification**: Robust identity verification system for US citizens.
- **Security**: Two-Factor Authentication (TOTP) and role-based access control.
- **Price Alerts**: Customizable in-app and email notifications for asset price movements.

## Tech Stack

- **Frontend**: React 18, Vite, TypeScript, Tailwind CSS.
- **Backend**: Firebase (Firestore, Authentication, Storage, Analytics).
- **Payments**: Stripe.
- **Animations**: Motion (Framer Motion).
- **Icons**: Lucide React.
- **Charts**: Recharts.

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- Firebase Project
- Stripe Account

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/your-username/goodwillmining-llc-project.git
   cd goodwillmining-llc-project
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure environment variables:
   Create a `.env` file based on `.env.example` and add your keys:
   ```env
   VITE_STRIPE_PUBLISHABLE_KEY=your_stripe_pub_key
   STRIPE_SECRET_KEY=your_stripe_secret_key
   VITE_GEMINI_API_KEY=your_gemini_api_key
   ```

## API Documentation

The application exposes several internal and external API integrations:

### Backend Endpoints (Express)
- `GET /api/health`: System health check and timestamp.
- `GET /api/prices`: Real-time commodity prices (Gold, Silver, Lithium, etc.).
- `POST /api/notify`: Sends email notifications via SMTP (requires `SMTP_*` env vars).
- `POST /api/create-checkout-session`: Initializes a Stripe Checkout session for deposits.

### Frontend Integrations
- **Firebase SDK**: Handles Authentication, Firestore (database), and Storage.
- **Stripe JS**: Handles client-side payment redirection.
- **Gemini AI (Google GenAI)**: Powers the "Strategic AI Advisor" in the Investor Portal.
- **WebSockets**: Real-time price ticker updates (connected to the main server).

4. Set up Firebase:
   Ensure your `firebase-applet-config.json` is correctly populated with your Firebase project credentials.

5. Run the development server:
   ```bash
   npm run dev
   ```

## Deployment

The project is designed to be deployed to Cloud Run or any static hosting provider (for the frontend) and Firebase for the backend services.

## License

Copyright © 2026 Goodwill Mining LLC. All rights reserved.
