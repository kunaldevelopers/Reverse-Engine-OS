const fs = require('fs/promises');

class FlowGraphGenerator {
    constructor(projectManager) {
        this.pm = projectManager;
    }

    async generate() {
        try {
            const apiMapContent = await fs.readFile(this.pm.getPath('api/api_map.json'), 'utf8');
            const apiMap = JSON.parse(apiMapContent);

            // Sort by timestamp
            apiMap.sort((a, b) => a.timestamp - b.timestamp);

            const flow = apiMap.map(a => ({
                step: a.method + ' ' + this.shortenUrl(a.url),
                timestamp: a.timestamp
            }));

            await this.pm.writeJson('api/api_flow.json', flow);

            // Generate Mermaid
            let mermaid = 'graph TD\n';
            mermaid += '  Start((Start Session)) --> ' + this.sanitize(flow[0].step) + '\n';
            
            for (let i = 0; i < flow.length - 1; i++) {
                mermaid += '  ' + this.sanitize(flow[i].step) + ' --> ' + this.sanitize(flow[i+1].step) + '\n';
            }

            return mermaid;
        } catch (e) {
            return 'No API flow captured.';
        }
    }

    shortenUrl(url) {
        try {
            const u = new URL(url);
            return u.pathname;
        } catch (e) {
            return url.substring(0, 30);
        }
    }

    sanitize(str) {
        return `"${str.replace(/"/g, "'")}"`;
    }
}

module.exports = FlowGraphGenerator;
