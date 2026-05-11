import { Jimp } from "jimp";
import { S3Client, GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3'; 

const s3 = new S3Client({}); 
const THUMBS = process.env.THUMBS_BUCKET; 

export const handler = async (event) => { 
  for (const rec of event.Records) { 
    const srcBucket = rec.s3.bucket.name; 
    const key = decodeURIComponent(rec.s3.object.key.replace(/\+/g, ' ')); 
    
    try {
      const obj = await s3.send(new GetObjectCommand({ Bucket: srcBucket, Key: key })); 
      const buf = await obj.Body.transformToByteArray(); 
      
      const image = await Jimp.read(Buffer.from(buf));
      image.resize({ w: 800 });
      const out = await image.getBuffer("image/jpeg");
      
      await s3.send(new PutObjectCommand({ Bucket: THUMBS, Key: key, Body: out, ContentType: 'image/jpeg' })); 
      console.log(`Successfully generated thumbnail for ${key}`);
    } catch (err) {
      console.error(`Error generating thumbnail for ${key}:`, err);
    }
  } 
  return { statusCode: 200 }; 
};
