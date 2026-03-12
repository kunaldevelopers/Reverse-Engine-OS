const fs = require('fs/promises');

class ReportGenerator {
    constructor(projectManager) {
        this.pm = projectManager;
    }

    async generate(mermaidDiagram) {
        await this.generateBlueprint(mermaidDiagram);
        await this.generateSummary();
    }

    async generateBlueprint(mermaid) {
        let md = `# Automation Blueprint: ${this.pm.projectName}\n\n`;
        
        md += `## API Sequence Flow\n\`\`\`mermaid\n${mermaid}\n\`\`\`\n\n`;

        md += `## Critical Endpoints & Parameters\n`;
        try {
            const params = JSON.parse(await fs.readFile(this.pm.getPath('api/api_parameters.json'), 'utf8'));
            params.forEach(p => {
                md += `### ${p.method} ${p.url}\n`;
                md += `- **Query**: \`${JSON.stringify(p.params.query)}\`\n`;
                md += `- **Body Template**: \`${JSON.stringify(p.params.body)}\`\n\n`;
            });
        } catch (e) {}

        md += `## Suggested Automation Workflow\n`;
        md += `1. **Auth**: Check \`auth/tokens.json\` for required headers.\n`;
        md += `2. **Triggers**: Review \`api/api_triggers.json\` to see which UI actions trigger these APIs.\n`;
        md += `3. **Replay**: Use generated scripts in \`scripts/replay_requests/\` as starting points.\n`;

        await fs.writeFile(this.pm.getPath('report/automation_blueprint.md'), md, 'utf8');
    }

    async generateSummary() {
        let summary = `# Project Summary: ${this.pm.projectName}\n\n`;
        
        try {
            const getJson = async (sub) => {
                try { return JSON.parse(await fs.readFile(this.pm.getPath(sub), 'utf8')); }
                catch (e) { return []; }
            };
            const getText = async (sub) => {
                try { return (await fs.readFile(this.pm.getPath(sub), 'utf8')).split('\n').filter(Boolean); }
                catch (e) { return []; }
            };

            const requests = await getJson('network/requests.json');
            const apis = await getJson('api/api_map.json');
            const media = await getText('media/videos.txt');
            const cookies = await getJson('storage/cookies.json');

            summary += `- **Total Requests Captured**: ${requests.length}\n`;
            summary += `- **APIs Discovered**: ${apis.length}\n`;
            summary += `- **Media Links Found**: ${media.length}\n`;
            summary += `- **Cookies Captured**: ${cookies.length}\n`;
        } catch (e) {
            summary += `Compilation error: ${e.message}\n`;
        }

        await fs.writeFile(this.pm.getPath('report/summary.md'), summary, 'utf8');
    }
}

module.exports = ReportGenerator;
