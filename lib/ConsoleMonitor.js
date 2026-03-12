class ConsoleMonitor {
    constructor(projectManager) {
        this.pm = projectManager;
    }

    async setup(page) {
        page.on('console', msg => {
            const text = `[${msg.type()}] ${msg.text()}`;
            if (msg.type() === 'error') {
                this.pm.appendLog('console/errors.txt', text);
            } else {
                this.pm.appendLog('console/logs.txt', text);
            }
        });

        page.on('pageerror', exception => {
            this.pm.appendLog('console/errors.txt', `[EXCEPTION] ${exception.message}\n${exception.stack}`);
        });
    }
}

module.exports = ConsoleMonitor;
