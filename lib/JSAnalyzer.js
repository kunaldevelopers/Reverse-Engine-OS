class JSAnalyzer {
    constructor(projectManager) {
        this.pm = projectManager;
        this.patterns = [
            /fetch\s*\(\s*['"`](.*?)['"`]/g,
            /axios\.(?:get|post|put|delete|patch)\s*\(\s*['"`](.*?)['"`]/g,
            /\.open\s*\(\s*['"`]\w+['"`]\s*,\s*['"`](.*?)['"`]/g // XHR
        ];
    }

    async setup(page) {
        page.on('response', async (response) => {
            if (response.request().resourceType() === 'script') {
                try {
                    const content = await response.text();
                    const endpoints = new Set();

                    for (const pattern of this.patterns) {
                        let match;
                        while ((match = pattern.exec(content)) !== null) {
                            if (match[1]) endpoints.add(match[1]);
                        }
                    }

                    if (endpoints.size > 0) {
                        await this.pm.appendJson('js/fetch_calls.json', {
                            scriptUrl: response.url(),
                            detectedEndpoints: Array.from(endpoints),
                            timestamp: Date.now()
                        });
                    }
                } catch (e) {
                    // Script content might not be available
                }
            }
        });
    }
}

module.exports = JSAnalyzer;
