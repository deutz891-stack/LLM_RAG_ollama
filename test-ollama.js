const http = require('http');

function makeRequest(method, path, data = null) {
    return new Promise((resolve, reject) => {
        const options = {
            hostname: 'localhost',
            port: 11434,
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
    console.log('Testing Ollama embedding API...\n');

    const res = await makeRequest('POST', '/api/embed', {
        model: 'nomic-embed-text:latest',
        input: 'John Smith is the introducer'
    });

    console.log('Status:', res.status);
    console.log('Response:', res.data);

    if (res.data.embeddings && res.data.embeddings.length > 0) {
        console.log(`✓ Embedding returned with ${res.data.embeddings[0].length} dimensions`);
    } else {
        console.log('✗ Embedding is empty');
    }
}

test().catch(console.error);
