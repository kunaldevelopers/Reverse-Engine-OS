const fs = require('fs/promises');
const path = require('path');

class ProjectManager {
    constructor(projectName) {
        this.projectName = projectName;
        this.projectPath = path.join(process.cwd(), 'projects', projectName);
        this.structure = [
            'network',
            'api',
            'media',
            'auth',
            'dom',
            'js',
            'storage',
            'console',
            'screenshots',
            'har',
            'scripts/replay_requests',
            'report'
        ];
    }

    /**
     * Initializes project directory structure
     */
    async init() {
        console.log(`Initializing project: ${this.projectName}...`);
        for (const folder of this.structure) {
            const fullPath = path.join(this.projectPath, folder);
            await fs.mkdir(fullPath, { recursive: true });
        }
        console.log(`Project structure created at: ${this.projectPath}`);
    }

    /**
     * Writes JSON data to a file
     */
    async writeJson(subPath, data) {
        const fullPath = path.join(this.projectPath, subPath);
        await fs.writeFile(fullPath, JSON.stringify(data, null, 2), 'utf8');
    }

    /**
     * Appends data to a JSON array file
     */
    async appendJson(subPath, item) {
        const fullPath = path.join(this.projectPath, subPath);
        let data = [];
        try {
            const content = await fs.readFile(fullPath, 'utf8');
            data = JSON.parse(content);
        } catch (e) {
            // File doesn't exist or is empty
        }
        data.push(item);
        await fs.writeFile(fullPath, JSON.stringify(data, null, 2), 'utf8');
    }

    /**
     * Appends text to a log file
     */
    async appendLog(subPath, text) {
        const fullPath = path.join(this.projectPath, subPath);
        await fs.appendFile(fullPath, text + '\n', 'utf8');
    }

    /**
     * Gets the absolute path for a sub-resource
     */
    getPath(subPath) {
        return path.join(this.projectPath, subPath);
    }
}

module.exports = ProjectManager;
