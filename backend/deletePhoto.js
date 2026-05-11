import { DynamoDBClient, DeleteItemCommand } from '@aws-sdk/client-dynamodb';
import { S3Client, DeleteObjectCommand } from '@aws-sdk/client-s3';

const ddb = new DynamoDBClient({});
const s3 = new S3Client({});

export const handler = async (event) => {
  try {
    const { userId, photoId } = JSON.parse(event.body || '{}');
    
    if (!userId || !photoId) {
      return { statusCode: 400, headers: { 'Access-Control-Allow-Origin': '*' }, body: "Missing userId or photoId" };
    }

    // 1. Delete from DynamoDB
    await ddb.send(new DeleteItemCommand({
      TableName: process.env.TABLE,
      Key: {
        userId: { S: userId },
        photoId: { S: photoId }
      }
    }));

    // 2. Delete from S3 Originals
    try {
      await s3.send(new DeleteObjectCommand({
        Bucket: process.env.ORIGINALS_BUCKET,
        Key: photoId
      }));
    } catch (e) {
      console.error("Error deleting from originals:", e);
    }

    // 3. Delete from S3 Thumbs
    try {
      await s3.send(new DeleteObjectCommand({
        Bucket: process.env.THUMBS_BUCKET,
        Key: photoId
      }));
    } catch (e) {
      console.error("Error deleting from thumbs:", e);
    }

    return {
      statusCode: 200,
      headers: { 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify({ success: true })
    };
  } catch (err) {
    console.error(err);
    return { statusCode: 500, headers: { 'Access-Control-Allow-Origin': '*' }, body: err.message };
  }
};
