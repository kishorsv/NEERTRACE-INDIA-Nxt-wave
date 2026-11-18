// AWS Lambda Entry Point for API Gateway HTTP API
import { app } from './server';
import { getDatabase } from './storage';

let isInitialized = false;

// Basic lightweight serverless express handler wrapper
export const handler = async (event: any, context: any) => {
  if (!isInitialized) {
    await getDatabase();
    isInitialized = true;
  }

  // Handle API Gateway HTTP API payload v2
  const path = event.rawPath || event.path || '/';
  const method = event.requestContext?.http?.method || event.httpMethod || 'GET';
  const headers = event.headers || {};
  const queryParams = event.queryStringParameters || {};
  const body = event.body ? (event.isBase64Encoded ? Buffer.from(event.body, 'base64').toString('utf8') : event.body) : null;

  return new Promise((resolve) => {
    // Mock response simulator for Lambda environment
    const mockReq: any = {
      method,
      url: path + (Object.keys(queryParams).length ? '?' + new URLSearchParams(queryParams).toString() : ''),
      headers,
      body: body ? JSON.parse(body) : {},
      query: queryParams
    };

    const mockRes: any = {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type,Authorization',
        'Access-Control-Allow-Methods': 'GET,POST,PATCH,PUT,DELETE,OPTIONS'
      },
      status(code: number) {
        this.statusCode = code;
        return this;
      },
      setHeader(name: string, value: string) {
        this.headers[name] = value;
      },
      json(data: any) {
        resolve({
          statusCode: this.statusCode,
          headers: this.headers,
          body: JSON.stringify(data)
        });
      },
      send(data: any) {
        resolve({
          statusCode: this.statusCode,
          headers: this.headers,
          body: typeof data === 'string' ? data : JSON.stringify(data)
        });
      }
    };

    app(mockReq, mockRes);
  });
};
