// netlify/functions/my-service.js
exports.handler = async (event, context) => {
  // Postman data is found in event.body (for POST) or event.queryStringParameters (for GET)
  const name = event.queryStringParameters.name || "World";

  return {
    statusCode: 200,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*", // Required for public access
    },
    body: JSON.stringify({ message: `Hello, ${name}!` }),
  };
};