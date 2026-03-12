class ScreenshotManager {
    constructor(projectManager) {
        this.pm = projectManager;
    }

    async setup(page) {
        this.page = page;

        // Screenshot on navigation
        page.on('framenavigated', () => this.takeScreenshot('nav'));

        // Periodic screenshot every 20s
        this.timer = setInterval(() => this.takeScreenshot('auto'), 20000);
    }

    async takeScreenshot(type) {
        try {
            const filename = `screenshot_${type}_${Date.now()}.png`;
            const fullPath = this.pm.getPath(`screenshots/${filename}`);
            await this.page.screenshot({ path: fullPath });
        } catch (e) {
            // Silently fail if page is hidden or closed
        }
    }

    stop() {
        if (this.timer) clearInterval(this.timer);
    }
}

module.exports = ScreenshotManager;
