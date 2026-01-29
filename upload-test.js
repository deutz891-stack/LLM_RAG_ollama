const fs = require('fs');
const http = require('http');
const path = require('path');

const filePath = 'c:\\Users\\douyu\\Desktop\\Explore\\dou_notebook\\public\\uploads\\test_doc.txt';
const fileContent = fs.readFileSync(filePath);

const options = {
    hostname: 'localhost',
    port: 3000,
    path: '/api/documents',
    method: 'POST',
    headers: {
        'Content-Type': 'multipart/form-data; boundary=----WebKitFormBoundary'
    }
};

const req = http.request(options, (res) => {
    let body = '';
    res.on('data', chunk => body += chunk);
    res.on('end', () => {
        console.log('Upload response:', res.statusCode);
        try {
            const data = JSON.parse(body);
            console.log('Success:', data);
        } catch (e) {
            console.log('Response:', body);
        }
    });
});

// Create form data manually
const boundary = '----WebKitFormBoundary';
const formData = [
    `--${boundary}`,
    'Content-Disposition: form-data; name="file"; filename="test_doc.txt"',
    'Content-Type: text/plain',
    '',
    fileContent.toString(),
    `--${boundary}--`,
    ''
].join('\r\n');

req.write(formData);
req.end();
