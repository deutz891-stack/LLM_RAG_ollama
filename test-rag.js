const http = require('http');

function makeRequest(method, path, data = null) {
    return new Promise((resolve, reject) => {
        const options = {
            hostname: 'localhost',
            port: 3000,
            path: path,
            method: method,
            headers: {
                'Content-Type': 'application/json'
            }
        };

        const req = http.request(options, (res) => {
            let body = '';
            res.on('data', chunk => body += chunk);
            res.on('end', () => {
                try {
                    resolve({
                        status: res.statusCode,
                        data: JSON.parse(body)
                    });
                } catch (e) {
                    resolve({
                        status: res.statusCode,
                        data: body
                    });
                }
            });
        });

        req.on('error', reject);
        if (data) req.write(JSON.stringify(data));
        req.end();
    });
}

async function test() {
    console.log('Testing RAG...');

    const docsRes = await makeRequest('GET', '/api/documents');
    console.log('Docs:', docsRes.data.totalChunks, 'chunks');

    const queryRes = await makeRequest('POST', '/api/chat', {
        query: 'who is the introducer'
    });

    console.log('Query response:', queryRes.status);
    console.log('Documents used:', queryRes.data.documents);
    console.log('Answer:', queryRes.data.answer ? queryRes.data.answer.substring(0, 100) : 'none');
}

test();
