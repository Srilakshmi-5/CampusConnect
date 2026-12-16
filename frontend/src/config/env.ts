export const env = {
  API_BASE_URL: (import.meta.env.VITE_API_BASE_URL as string | undefined) || '/api',
  USE_MOCK_AUTH:
    ((import.meta.env.VITE_USE_MOCK_AUTH as string | undefined) ?? 'true') !== 'false',
  AWS_REGION: (import.meta.env.VITE_AWS_REGION as string | undefined) || 'us-east-1',
  COGNITO_USER_POOL_ID:
    (import.meta.env.VITE_COGNITO_USER_POOL_ID as string | undefined) || '',
  COGNITO_CLIENT_ID:
    (import.meta.env.VITE_COGNITO_CLIENT_ID as string | undefined) || '',
};
