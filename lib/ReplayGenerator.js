const fs = require('fs/promises');
const path = require('path');

class ReplayGenerator {
    constructor(projectManager) {
        this.pm = projectManager;
    }

    async generate() {
        try {
            const apiMapContent = await fs.readFile(this.pm.getPath('api/api_map.json'), 'utf8');
            const apiMap = JSON.parse(apiMapContent);
            const paramsContent = await fs.readFile(this.pm.getPath('api/api_parameters.json'), 'utf8');
            const parameters = JSON.parse(paramsContent);

            const processed = new Set();

            for (const api of apiMap) {
                const key = `${api.method}_${api.url}`;
                if (processed.has(key)) continue;
                processed.add(key);

                const paramData = parameters.find(p => p.url === api.url && p.method === api.method);
                await this.createScript(api, paramData);
            }
        } catch (e) {
            console.error('Error generating replay scripts:', e.message);
        }
    }

    async createScript(api, paramData) {
        const name = api.url.split('/').pop().split('?')[0] || 'api_request';
        const filename = `${api.method.toLowerCase()}_${name}_${Date.now()}.js`;
        const scriptPath = this.pm.getPath(`scripts/replay_requests/${filename}`);

        const body = paramData?.params?.body ? JSON.stringify(paramData.params.body, null, 2) : 'null';
        const params = paramData?.params?.query ? JSON.stringify(paramData.params.query, null, 2) : '{}';

        const scriptContent = `
const axios = require('axios');

async function replay() {
    console.log('Replaying: ${api.method} ${api.url}');
    try {
        const response = await axios({
            method: '${api.method}',
            url: '${api.url}',
            params: ${params},
            data: ${body},
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
                // Add captured authentication headers here
            }
        });
        console.log('Status:', response.status);
        console.log('Response Body:', JSON.stringify(response.data, null, 2));
    } catch (error) {
        console.error('Replay Failed:', error.response ? error.response.status : error.message);
        if (error.response) console.error(error.response.data);
    }
}

replay();
        `.trim();

        await fs.writeFile(scriptPath, scriptContent, 'utf8');
    }
}

module.exports = ReplayGenerator;
