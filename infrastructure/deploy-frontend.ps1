param(
  [Parameter(Mandatory=$true)][string]$BucketName,
  [Parameter(Mandatory=$true)][string]$DistributionId
)

$ErrorActionPreference = "Stop"

Write-Host "Building CampusConnect frontend..." -ForegroundColor Cyan
npm --prefix frontend run build

Write-Host "Uploading static assets to S3 bucket: $BucketName..." -ForegroundColor Cyan
aws s3 sync frontend/dist "s3://$BucketName" --delete --cache-control "public,max-age=31536000,immutable" --exclude "index.html"
aws s3 cp frontend/dist/index.html "s3://$BucketName/index.html" --cache-control "no-cache,no-store,must-revalidate"

Write-Host "Invalidating CloudFront cache ($DistributionId)..." -ForegroundColor Cyan
aws cloudfront create-invalidation --distribution-id $DistributionId --paths "/*"

Write-Host "Deployment complete!" -ForegroundColor Green
