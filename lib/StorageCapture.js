class StorageCapture {
    constructor(projectManager) {
        this.pm = projectManager;
    }

    async setup(page, context) {
        this.page = page;
        this.context = context;

        // Take snapshot on navigation
        page.on('framenavigated', () => this.capture());
    }

    async capture() {
        try {
            const cookies = await this.context.cookies();
            await this.pm.writeJson('storage/cookies.json', cookies);

            const storage = await this.page.evaluate(() => {
                return {
                    localStorage: { ...localStorage },
                    sessionStorage: { ...sessionStorage }
                };
            });

            await this.pm.writeJson('storage/localStorage.json', storage.localStorage);
            await this.pm.writeJson('storage/sessionStorage.json', storage.sessionStorage);
        } catch (e) {
            // Page might be closed or detached
        }
    }
}

module.exports = StorageCapture;
