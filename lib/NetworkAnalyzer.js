const path = require('path');

class NetworkAnalyzer {
    constructor(projectManager) {
        this.pm = projectManager;
        this.apiKeywords = ['api', 'graphql', 'ajax', 'fetch'];
        this.mediaExtensions = ['.mp4', '.m3u8', '.webm', '.ts'];
        this.mediaKeywords = ['cdn', 'video'];
        this.authHeaders = ['authorization', 'csrf', 'token', 'signature', 'x-api-key'];
    }

    /**
     * Initializes network listeners on the Playwright page
     */
    async setup(page) {
        this.page = page;

        // Monitor requests
        page.on('request', async (request) => {
            const timing = {
                url: request.url(),
                method: request.method(),
                startTime: Date.now()
            };

            await this.pm.appendJson('network/requests.json', {
                url: request.url(),
                method: request.method(),
                headers: request.headers(),
                postData: request.postData(),
                resourceType: request.resourceType(),
                timestamp: timing.startTime
            });

            // Store timing start
            this.activeRequests = this.activeRequests || new Map();
            this.activeRequests.set(request, timing);

            // API Detection
            if (this.isApi(request)) {
                await this.pm.appendJson('api/api_map.json', {
                    url: request.url(),
                    method: request.method(),
                    timestamp: timing.startTime
                });
                
                // Parameter Extraction (Conceptual)
                await this.extractParameters(request);
            }

            // Auth Header Detection
            this.detectAuth(request.headers());
        });

        // Monitor responses
        page.on('response', async (response) => {
            const request = response.request();
            const timing = this.activeRequests?.get(request);
            const endTime = Date.now();
            
            if (timing) {
                const duration = endTime - timing.startTime;
                await this.pm.appendJson('network/request_timings.json', {
                    url: response.url(),
                    method: response.request().method(),
                    duration: duration,
                    timestamp: endTime
                });
                this.activeRequests.delete(request);
            }

            const headers = response.headers();
            const contentType = headers['content-type'] || '';

            const responseData = {
                url: response.url(),
                status: response.status(),
                headers: headers,
                timestamp: endTime
            };

            // Capture Response Body for relevant types
            if (contentType.includes('application/json') || contentType.includes('text/')) {
                try {
                    const body = await response.text();
                    responseData.body = body;
                } catch (e) {
                    responseData.bodyError = 'Could not capture body: ' + e.message;
                }
            }

            await this.pm.appendJson('network/responses.json', responseData);

            // Media Detection
            this.detectMedia(response);

            // Download Event Detection
            this.detectDownload(response);
        });
    }

    isApi(request) {
        const url = request.url().toLowerCase();
        const headers = request.headers();
        const contentType = headers['content-type'] || '';
        
        const matchesKeyword = this.apiKeywords.some(kw => url.includes(kw));
        const matchesType = contentType.includes('application/json');
        
        return matchesKeyword || matchesType;
    }

    async detectAuth(headers) {
        const found = {};
        for (const [key, value] of Object.entries(headers)) {
            const lowerKey = key.toLowerCase();
            if (this.authHeaders.some(ah => lowerKey.includes(ah))) {
                found[key] = value;
            }
        }
        if (Object.keys(found).length > 0) {
            await this.pm.appendJson('auth/tokens.json', {
                timestamp: Date.now(),
                headers: found
            });
        }
    }

    async detectMedia(response) {
        const url = response.url().toLowerCase();
        const isMedia = this.mediaExtensions.some(ext => url.endsWith(ext)) || 
                        this.mediaKeywords.some(kw => url.includes(kw));
        
        if (isMedia) {
            if (url.includes('cdn')) {
                await this.pm.appendLog('media/cdn_links.txt', url);
            } else {
                await this.pm.appendLog('media/videos.txt', url);
            }
        }
    }

    async detectDownload(response) {
        const headers = response.headers();
        const disposition = headers['content-disposition'] || '';
        const contentType = headers['content-type'] || '';

        if (disposition.includes('attachment') || contentType.includes('video/') || contentType.includes('application/octet-stream')) {
            await this.pm.appendJson('media/download_events.json', {
                url: response.url(),
                headers: headers,
                timestamp: Date.now()
            });
        }
    }

    async extractParameters(request) {
        const urlObj = new URL(request.url());
        const params = {
            query: Object.fromEntries(urlObj.searchParams),
            body: null
        };

        const postData = request.postData();
        if (postData) {
            try {
                params.body = JSON.parse(postData);
            } catch (e) {
                params.body = postData;
            }
        }

        await this.pm.appendJson('api/api_parameters.json', {
            url: request.url(),
            method: request.method(),
            params: params,
            timestamp: Date.now()
        });
    }
}

module.exports = NetworkAnalyzer;
