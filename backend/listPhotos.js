import { DynamoDBClient, QueryCommand } from '@aws-sdk/client-dynamodb';
import { unmarshall } from '@aws-sdk/util-dynamodb';

const ddb = new DynamoDBClient({});

export const handler = async (event) => {
  try {
    const userId = event.queryStringParameters?.userId;
    if (!userId) {
      return { statusCode: 400, headers: { 'Access-Control-Allow-Origin': '*' }, body: "Missing userId" };
    }

    const command = new QueryCommand({
      TableName: process.env.TABLE,
      IndexName: "uploadedAtIndex",
      KeyConditionExpression: "userId = :uid",
      ExpressionAttributeValues: {
        ":uid": { S: userId }
      },
      ScanIndexForward: false // Sort by date descending
    });

    const response = await ddb.send(command);
    const photos = response.Items.map(item => unmarshall(item));

    return {
      statusCode: 200,
      headers: { 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify(photos)
    };
  } catch (err) {
    console.error(err);
    return { statusCode: 500, headers: { 'Access-Control-Allow-Origin': '*' }, body: err.message };
  }
};
