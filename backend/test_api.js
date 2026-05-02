const http = require('http');

const data = JSON.stringify({ ingredient: 'apple' });

const options = {
  hostname: 'localhost',
  port: 3000,
  path: '/api/nutrition',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': data.length
  }
};

const req = http.request(options, (res) => {
  let body = '';
  res.on('data', (chunk) => body += chunk);
  res.on('end', () => {
    console.log("Response Status:", res.statusCode);
    console.log("Response Body:", body);
  });
});

req.on('error', (e) => console.error(e));
req.write(data);
req.end();
