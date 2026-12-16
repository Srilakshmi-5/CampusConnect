#!/usr/bin/env bash
set -euo pipefail

BUCKET_NAME="${1:?Usage: ./deploy-frontend.sh <s3-bucket-name> <cloudfront-distribution-id>}"
DISTRIBUTION_ID="${2:?Usage: ./deploy-frontend.sh <s3-bucket-name> <cloudfront-distribution-id>}"

echo "Building CampusConnect frontend..."
npm --prefix frontend run build

echo "Syncing static assets to s3://${BUCKET_NAME}..."
aws s3 sync frontend/dist "s3://${BUCKET_NAME}" --delete --cache-control "public,max-age=31536000,immutable" --exclude "index.html"
aws s3 cp frontend/dist/index.html "s3://${BUCKET_NAME}/index.html" --cache-control "no-cache,no-store,must-revalidate"

echo "Creating CloudFront invalidation for ${DISTRIBUTION_ID}..."
aws cloudfront create-invalidation --distribution-id "${DISTRIBUTION_ID}" --paths "/*"

echo "Deployment complete!"
