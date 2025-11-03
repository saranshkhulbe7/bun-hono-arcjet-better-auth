export const digitalOceanCreds = {
  region: process.env.DO_SPACES_REGION!,
  key: process.env.DO_SPACES_KEY!,
  secret: process.env.DO_SPACES_SECRET!,
  bucket: process.env.DO_SPACES_BUCKET!,
  // Always the non-CDN API endpoint:
  endpoint: process.env.DO_SPACES_S3_ENDPOINT!, // e.g. https://nyc3.digitaloceanspaces.com
  // For generating public read URLs:
  publicBase: process.env.DO_SPACES_PUBLIC_BASE!, // e.g. https://test-storage.xpoll.io
};
