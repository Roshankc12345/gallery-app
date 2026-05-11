# ☁️ Cloud Photo Gallery

A full-stack, serverless photo gallery application built with **React**, **AWS Lambda**, **Amazon S3**, **DynamoDB**, **Cognito**, and **CloudFront**.

## 🚀 Features

- **Secure Authentication**: User login and registration via Amazon Cognito.
- **Fast Uploads**: Direct-to-S3 uploads using secure Presigned URLs.
- **Automatic Image Processing**: AWS Lambda trigger resizes images to 800px thumbnails upon upload.
- **Global Content Delivery**: Images are served via CloudFront for low-latency access.
- **Dynamic Gallery**: Real-time listing, sorting (newest first), and management of photos.
- **Management Tools**: 
  - 📋 Copy CloudFront URL to clipboard.
  - ⬇️ Download original images.
  - 🗑️ Delete photos (removes from S3 and DynamoDB).

## 🛠️ Technology Stack

- **Frontend**: React (Vite), Axios, oidc-client-ts.
- **Backend**: Serverless Framework, Node.js 18.x.
- **Database**: Amazon DynamoDB (with GSI for sorting).
- **Storage**: Amazon S3 (Originals and Thumbnails buckets).
- **Processing**: AWS Lambda (S3 Triggers) + Jimp.
- **CDN**: Amazon CloudFront.

## 📦 Installation & Setup

### 1. Clone the repository
```bash
git clone <your-repo-url>
cd gallery-app
```

### 2. Frontend Setup
```bash
npm install
npm run dev
```

### 3. Backend Setup
```bash
cd backend
npm install
npx serverless deploy
```

## 📜 Configuration

The following AWS resources must be configured in `backend/serverless.yml`:
- `originalsBucket`: Name of your S3 bucket for original uploads.
- `thumbsBucket`: Name of your S3 bucket for thumbnails.
- `TABLE`: DynamoDB table name (default: `photos`).

The frontend configuration is located in `src/App.jsx` and `src/main.jsx`:
- `API`: Your API Gateway endpoint.
- `CLOUDFRONT_DOMAIN`: Your CloudFront distribution URL.
- `authority` / `client_id`: Your Cognito User Pool details.

## 📄 License
MIT
