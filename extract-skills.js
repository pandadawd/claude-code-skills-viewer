const fs = require('fs');
const path = require('path');

const SKILLS_DIR = '/home/zhkj/.claude';

// 扫描目录获取所有 SKILL.md 文件
function findSkillFiles(dir, files = []) {
    const items = fs.readdirSync(dir);
    for (const item of items) {
        const fullPath = path.join(dir, item);
        const stat = fs.statSync(fullPath);

        if (stat.isDirectory() && !item.startsWith('.') && item !== 'node_modules') {
            // 跳过 cache 目录中的版本子目录
            if (item === 'cache') {
                // 直接扫描 cache 下的子目录
                try {
                    const cacheItems = fs.readdirSync(fullPath);
                    for (const cacheItem of cacheItems) {
                        const cachePath = path.join(fullPath, cacheItem);
                        const cacheStat = fs.statSync(cachePath);
                        if (cacheStat.isDirectory()) {
                            findSkillFiles(cachePath, files);
                        }
                    }
                } catch (e) {}
            } else {
                findSkillFiles(fullPath, files);
            }
        } else if (item === 'SKILL.md') {
            files.push(fullPath);
        }
    }
    return files;
}

// 解析 YAML frontmatter
function parseFrontmatter(content) {
    const match = content.match(/^---\n([\s\S]*?)\n---/);
    if (!match) return null;

    const frontmatter = match[1];
    const result = {};

    frontmatter.split('\n').forEach(line => {
        const colonIndex = line.indexOf(':');
        if (colonIndex > -1) {
            const key = line.substring(0, colonIndex).trim();
            let value = line.substring(colonIndex + 1).trim();

            // 移除引号
            if ((value.startsWith('"') && value.endsWith('"')) ||
                (value.startsWith("'") && value.endsWith("'"))) {
                value = value.slice(1, -1);
            }

            result[key] = value;
        }
    });

    return result;
}

// 解析 skill 内容
function parseSkill(filePath) {
    try {
        const content = fs.readFileSync(filePath, 'utf-8');
        const frontmatter = parseFrontmatter(content);

        if (!frontmatter || !frontmatter.name) {
            return null;
        }

        // 提取标题 (第一个 # 后的内容)
        const titleMatch = content.match(/^#\s+(.+)$/m);
        const title = titleMatch ? titleMatch[1] : frontmatter.name;

        // 提取前几行内容作为预览
        const body = content.replace(/^---[\s\S]*?---\n/, '').trim();
        const lines = body.split('\n').filter(l => l.trim() && !l.startsWith('#'));
        const preview = lines.slice(0, 5).join(' ').substring(0, 200);

        // 确定分类
        let category = 'other';
        if (filePath.includes('superpowers')) {
            category = 'superpowers';
        } else if (filePath.includes('ui-ux-pro-max')) {
            category = 'ui-ux';
        } else if (filePath.includes('mcp-server-dev')) {
            category = 'mcp';
        } else if (filePath.includes('plugin-dev')) {
            category = 'plugin';
        } else if (filePath.includes('marketplaces')) {
            category = 'plugin';
        }

        return {
            name: frontmatter.name,
            description: frontmatter.description,
            title,
            preview,
            path: filePath,
            category
        };
    } catch (e) {
        console.error(`Error parsing ${filePath}:`, e.message);
        return null;
    }
}

// 主程序
const skillFiles = findSkillFiles(SKILLS_DIR);
const skills = skillFiles
    .map(parseSkill)
    .filter(s => s !== null);

// 按分类分组
const grouped = {};
skills.forEach(skill => {
    if (!grouped[skill.category]) {
        grouped[skill.category] = [];
    }
    grouped[skill.category].push(skill);
});

// 输出 JSON
console.log(JSON.stringify({ skills, grouped }, null, 2));
