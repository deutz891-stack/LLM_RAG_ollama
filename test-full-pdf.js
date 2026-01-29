const fs = require('fs');
const path = require('path');
const http = require('http');

// Find the PDF file
const uploadsDir = 'c:\\Users\\douyu\\Desktop\\Explore\\dou_notebook\\public\\uploads';
const files = fs.readdirSync(uploadsDir);
const pdfFile = files.find(f => f.includes('1min科普'));

if (!pdfFile) {
    console.log('No PDF found with "1min科普" in name');
    console.log('Available files:', files);
    process.exit(1);
}

console.log(`Found PDF: ${pdfFile}\n`);

const filePath = path.join(uploadsDir, pdfFile);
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
            console.log('Uploaded:', data);

            // Now test query
            setTimeout(() => {
                testQuery();
            }, 500);
        } catch (e) {
            console.log('Response:', body);
        }
    });
});

// Create form data
const boundary = '----WebKitFormBoundary';
const formData = [
    `--${boundary}`,
    `Content-Disposition: form-data; name="file"; filename="${pdfFile}"`,
    'Content-Type: application/pdf',
    '',
    fileContent.toString('binary'),
    `--${boundary}--`,
    ''
].join('\r\n');

req.write(formData, 'binary');
req.end();

function testQuery() {
    console.log('\n\nTesting queries...\n');

    const queryOptions = {
        hostname: 'localhost',
        port: 3000,
        path: '/api/chat',
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        }
    };

    const queries = [
        'who is the introducer',
        'what is the main topic',
        '发言人是谁'
    ];

    let completed = 0;
    queries.forEach((query, index) => {
        setTimeout(() => {
            const req = http.request(queryOptions, (res) => {
                let body = '';
                res.on('data', chunk => body += chunk);
                res.on('end', () => {
                    try {
                        const data = JSON.parse(body);
                        console.log(`\n[Query ${index + 1}] "${query}"`);
                        console.log(`Documents used: ${data.documents.length}`);
                        if (data.documents.length > 0) {
                            console.log(`  - ${data.documents.join('\n  - ')}`);
                        }
                        console.log(`Answer: ${data.answer.substring(0, 150)}...`);
                    } catch (e) {
                        console.log('Error parsing response');
                    }
                    completed++;
                    if (completed === queries.length) {
                        console.log('\n✓ All tests completed!');
                    }
                });
            });

            req.write(JSON.stringify({ query, stream: false }));
            req.end();
        }, index * 1000);
    });
}
