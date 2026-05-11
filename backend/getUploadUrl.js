import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3'; 
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'; 
const s3 = new S3Client({}); 
const BUCKET = process.env.ORIGINALS_BUCKET; 
export const handler = async (event) => { 
  try {
    const { fileName, contentType } = JSON.parse(event.body || '{}'); 
    // We should extract userId from the cognito token or body. The instructions say the frontend sends Authorization header.
    // Let's use the userId from body for now as the instructor snippet expects it, or pass it from token. 
    // Actually the instructor snippet: const { userId, fileName, contentType } = JSON.parse(event.body || '{}'); 
    const { userId } = JSON.parse(event.body || '{}'); 
    
    const key = `${userId}/${Date.now()}-${fileName.replace(/\s+/g, '_')}`; 
    const cmd = new PutObjectCommand({ Bucket: BUCKET, Key: key, ContentType: contentType }); 
    const url = await getSignedUrl(s3, cmd, { expiresIn: 300 }); 
    
    return { 
      statusCode: 200, 
      headers: { 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify({ url, key }) 
    }; 
  } catch (err) {
    return { statusCode: 500, headers: { 'Access-Control-Allow-Origin': '*' }, body: err.message };
  }
};
