class DOMRecorder {
    constructor(projectManager) {
        this.pm = projectManager;
    }

    /**
     * Injects client-side recording script and exposes callback
     */
    async setup(page) {
        this.page = page;

        // Expose function to Node.js
        await page.exposeFunction('onUserAction', async (action) => {
            const timestamp = Date.now();
            const actionData = {
                ...action,
                timestamp: timestamp
            };

            await this.pm.appendJson('dom/user_actions.json', actionData);

            // Trigger Correlation
            this.lastAction = actionData;
        });

        // Monitor Network for correlation
        page.on('request', async (request) => {
            if (this.lastAction) {
                const now = Date.now();
                const delta = now - this.lastAction.timestamp;

                // If request happens within 500ms of an action, correlate them
                if (delta < 500) {
                    await this.pm.appendJson('api/api_triggers.json', {
                        action: `${this.lastAction.type} ${this.lastAction.selector}`,
                        api: request.url(),
                        method: request.method(),
                        deltaMs: delta,
                        timestamp: now
                    });
                }
            }
        });

        // Inject script to track interaction
        await page.addInitScript(() => {
            const getSelector = (el) => {
                if (el.id) return `#${el.id}`;
                if (el.className) return `.${el.className.split(' ').join('.')}`;
                return el.tagName.toLowerCase();
            };

            const record = (type, e) => {
                const target = e.target;
                window.onUserAction({
                    type: type,
                    selector: getSelector(target),
                    text: target.innerText?.substring(0, 50),
                    value: target.value
                });
            };

            window.addEventListener('click', (e) => record('click', e), true);
            window.addEventListener('input', (e) => record('input', e), true);
            window.addEventListener('submit', (e) => record('submit', e), true);
            window.addEventListener('scroll', () => {
                // Throttled scroll would be better, but keeping it simple for now
                window.onUserAction({ type: 'scroll', selector: 'window' });
            }, { passive: true });
        });
    }
}

module.exports = DOMRecorder;
