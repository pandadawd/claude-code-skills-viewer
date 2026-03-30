const fs = require('fs');
const path = require('path');

const SKILLS_DIR = '/home/zhkj/.claude';
const OUTPUT_FILE = __dirname + '/index.html';

// 中文名称和描述映射表
const SKILL_NAMES_CN = {
    // superpowers
    'brainstorming': { name: '头脑风暴', description: '在创意工作前使用 - 创建功能、构建组件、添加功能或修改行为前探索用户意图、需求和设计。' },
    'writing-plans': { name: '编写计划', description: '当你有规范或需求要实现多步骤任务时使用，在编写代码之前。' },
    'executing-plans': { name: '执行计划', description: '当你有一份书面实施计划要在单独的会话中执行并有审查检查点时使用。' },
    'systematic-debugging': { name: '系统调试', description: '遇到任何 bug、测试失败或意外行为时使用，在提出修复方案之前。' },
    'test-driven-development': { name: '测试驱动开发', description: '实现任何功能或 bug 修复时使用，在编写实现代码之前。' },
    'verification-before-completion': { name: '完成前验证', description: '当你声称工作已完成、修复或通过时使用，需要运行验证命令并确认输出。' },
    'finishing-a-development-branch': { name: '完成开发分支', description: '实现完成、所有测试通过后，需要决定如何集成工作时使用。' },
    'dispatching-parallel-agents': { name: '并行代理调度', description: '面对 2 个或更多独立任务且没有共享状态或顺序依赖时使用。' },
    'subagent-driven-development': { name: '子代理开发', description: '在当前会话中执行具有独立任务的实施计划时使用。' },
    'using-git-worktrees': { name: '使用 Git Worktree', description: '开始需要与当前工作区隔离的功能工作或执行实施计划之前使用。' },
    'using-superpowers': { name: '使用 Superpowers', description: '在任何对话开始时使用 - 建立如何查找和使用技能的规则。' },
    'requesting-code-review': { name: '请求代码审查', description: '完成任务、实施重大功能或合并前验证工作时使用。' },
    'receiving-code-review': { name: '接收代码审查', description: '收到代码审查反馈时使用，在实现建议之前。' },
    'writing-skills': { name: '编写技能', description: '创建新技能、编辑现有技能或验证技能部署前使用。' },

    // ui-ux
    'ui-ux-pro-max': { name: 'UI/UX 设计大师', description: 'Web 和移动端的 UI/UX 设计智能。包含 50+ 样式、161 种配色方案、57 种字体搭配。' },
    'frontend-design': { name: '前端设计', description: '创建独特、生产级的前端界面，具有高设计质量。生成创意、优雅的代码，避免通用的 AI 美学。' },
    'design-dna': { name: '设计 DNA', description: '在三个维度上提取、定义和应用设计 DNA：设计系统（token）、设计风格（质感）、视觉效果。' },

    // mcp
    'build-mcp-server': { name: '构建 MCP 服务器', description: '构建和部署 Model Context Protocol 服务器。' },
    'build-mcp-app': { name: '构建 MCP 应用', description: '使用 MCP SDK 构建应用。' },
    'build-mcpb': { name: '构建 MCPb', description: '构建 MCP 增强包。' },

    // plugin-dev
    'agent-development': { name: '代理开发', description: '开发 Claude Code Agent。' },
    'command-development': { name: '命令开发', description: '开发 Claude Code 命令。' },
    'hook-development': { name: '钩子开发', description: '开发 Claude Code 钩子。' },
    'plugin-settings': { name: '插件设置', description: '配置 Claude Code 插件设置。' },
    'mcp-integration': { name: 'MCP 集成', description: '集成 Model Context Protocol。' },
    'plugin-structure': { name: '插件结构', description: '理解 Claude Code 插件结构。' },
    'skill-development': { name: '技能开发', description: '开发 Claude Code 技能。' },

    // 其他
    'claude-md-improver': { name: 'Claude MD 优化', description: '改进 Claude Code 的 Markdown 输出质量。' },
    'claude-automation-recommender': { name: '自动化推荐', description: '推荐 Claude Code 自动化配置。' },
    'math-olympiad': { name: '数学奥林匹克', description: '解决数学奥赛问题。' },
    'playground': { name: '游乐场', description: '使用各种模板进行创意工作。' },
    'writing-rules': { name: '编写规则', description: '编写 hookify 规则。' },
    'example-skill': { name: '示例技能', description: '技能开发示例。' },
    'example-command': { name: '示例命令', description: '命令开发示例。' },
    'access': { name: '访问权限', description: '配置外部插件访问权限。' },
    'configure': { name: '配置', description: '配置外部插件。' },
    'skill-creator': { name: '技能创建器', description: '创建新的 Claude Code 技能。' },
};

// 默认翻译函数
function translateSkill(name, originalDesc) {
    const mapping = SKILL_NAMES_CN[name];
    if (mapping) {
        return {
            name: mapping.name,
            description: mapping.description
        };
    }
    // 如果没有映射，尝试智能翻译
    return {
        name: name.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '),
        description: originalDesc
    };
}

// 扫描目录获取所有 SKILL.md 文件
function findSkillFiles(dir, files = []) {
    const items = fs.readdirSync(dir);
    for (const item of items) {
        const fullPath = path.join(dir, item);
        const stat = fs.statSync(fullPath);

        if (stat.isDirectory() && !item.startsWith('.') && item !== 'node_modules') {
            if (item === 'cache') {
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

            if ((value.startsWith('"') && value.endsWith('"')) ||
                (value.startsWith("'") && value.endsWith("'"))) {
                value = value.slice(1, -1);
            }

            result[key] = value;
        }
    });

    return result;
}

// 解析 Markdown 为带高亮的 HTML
function parseMarkdown(content) {
    let html = content;

    // 转义 HTML 特殊字符
    html = html
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

    // 代码块 (先处理，防止其他转换影响)
    html = html.replace(/```(\w*)\n([\s\S]*?)```/g,
        '<pre class="code-block"><code class="lang-$1">$2</code></pre>');

    // 行内代码
    html = html.replace(/`([^`]+)`/g, '<code class="inline">$1</code>');

    // 标题
    html = html.replace(/^### (.+)$/gm, '<h3 class="section-title">$1</h3>');
    html = html.replace(/^## (.+)$/gm, '<h2 class="section-title">$1</h2>');
    html = html.replace(/^# (.+)$/gm, '<h1>$1</h1>');

    // 加粗关键词
    html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

    // 列表项 - 识别关键动作词
    html = html.replace(/^[-*] (Must|必须|Use|使用|When|当|Before|在...之前|After|在...之后|Don't|不要)/gim,
        '<li class="important">$&</li>');
    html = html.replace(/^[-*] (.+)$/gm, '<li>$1</li>');

    // 表格 - 简单转换
    html = html.replace(/^\|(.+)\|$/gm, (match, content) => {
        const cells = content.split('|').map(c => c.trim());
        if (cells.every(c => c.match(/^-+$/))) {
            return '';
        }
        return '<tr>' + cells.map(c => `<td>${c}</td>`).join('') + '</tr>';
    });

    // 段落
    html = html.replace(/^(?!<[hplo]|<pre|<tr)(.+)$/gm, '<p>$1</p>');

    // 清理空段落
    html = html.replace(/<p>\s*<\/p>/g, '');

    // 将连续的 <li> 包装在 <ul>
    html = html.replace(/(<li class="important">.*?<\/li>)+/gs, '<ul class="important-list">$&</ul>');
    html = html.replace(/(<li>(?!class="important").*?<\/li>)+/gs, '<ul>$&</ul>');

    return html;
}

// 提取关键信息
function extractKeyInfo(content) {
    const lines = content.split('\n');
    const keyInfo = {
        overview: '',
        whenToUse: [],
        keyPoints: [],
        examples: []
    };

    // 提取 overview (第一段)
    for (const line of lines) {
        if (line.trim() && !line.startsWith('#') && !line.startsWith('-') && !line.startsWith('*')) {
            keyInfo.overview += line + ' ';
            if (keyInfo.overview.length > 200) break;
        }
    }

    // 提取 "When to use" 部分
    const whenMatch = content.match(/When to Use[\s\S]*?(?=##|\n##|$)/i);
    if (whenMatch) {
        const whenText = whenMatch[0];
        const items = whenText.match(/^- .+$/gm) || [];
        keyInfo.whenToUse = items.map(i => i.replace(/^-\s*/, '')).slice(0, 5);
    }

    // 提取 "Must" 或 "必须" 关键点
    const mustMatch = content.match(/(Must|必须|Important|重要):[\s\S]*?(?=##|\n##|$)/gi);
    if (mustMatch) {
        keyInfo.keyPoints.push(...mustMatch[0].split('\n').filter(l => l.trim()).slice(0, 3));
    }

    return keyInfo;
}

// 解析 skill 内容
function parseSkill(filePath) {
    try {
        const content = fs.readFileSync(filePath, 'utf-8');
        const frontmatter = parseFrontmatter(content);

        if (!frontmatter || !frontmatter.name) {
            return null;
        }

        const titleMatch = content.match(/^#\s+(.+)$/m);
        const title = titleMatch ? titleMatch[1] : frontmatter.name;

        const body = content.replace(/^---[\s\S]*?---\n/, '').trim();
        const lines = body.split('\n').filter(l => l.trim() && !l.startsWith('#'));
        const preview = lines.slice(0, 3).join(' ').substring(0, 200);

        // 解析 Markdown 为 HTML
        const fullContent = parseMarkdown(body);

        // 提取关键信息
        const keyInfo = extractKeyInfo(body);

        let category = 'other';
        if (filePath.includes('superpowers')) {
            category = 'superpowers';
        } else if (filePath.includes('ui-ux-pro-max')) {
            category = 'ui-ux';
        } else if (filePath.includes('mcp-server-dev')) {
            category = 'mcp';
        } else if (filePath.includes('plugin-dev') || filePath.includes('plugin/')) {
            category = 'plugin';
        } else if (filePath.includes('marketplaces')) {
            category = 'marketplace';
        } else if (filePath.includes('/skills/')) {
            category = 'custom';
        }

        // 获取中文翻译
        const translated = translateSkill(frontmatter.name, frontmatter.description);

        return {
            name: frontmatter.name,  // 保留原始名称用于复制
            nameCn: translated.name,   // 中文名称
            description: frontmatter.description,
            descriptionCn: translated.description,  // 中文描述
            title: translated.name,    // 使用中文名作为标题
            preview,
            fullContent,
            keyInfo,
            path: filePath,
            category
        };
    } catch (e) {
        console.error(`Error parsing ${filePath}:`, e.message);
        return null;
    }
}

// 生成 HTML
function generateHTML(skills) {
    const skillsJSON = Buffer.from(JSON.stringify(skills)).toString('base64');

    return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Claude Code Skills 浏览器</title>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
    <style>
        :root {
            --primary: #6366f1;
            --primary-hover: #4f46e5;
            --primary-light: #818cf8;
            --accent: #22d3ee;
            --accent-pink: #f472b6;
            --bg: #09090b;
            --bg-card: #18181b;
            --bg-card-hover: #27272a;
            --bg-glass: rgba(24, 24, 27, 0.8);
            --text: #fafafa;
            --text-muted: #a1a1aa;
            --border: rgba(255, 255, 255, 0.1);
            --shadow: 0 0 40px rgba(99, 102, 241, 0.15);
        }

        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
            background: var(--bg);
            color: var(--text);
            min-height: 100vh;
            line-height: 1.6;
            background-image:
                radial-gradient(ellipse at 20% 0%, rgba(99, 102, 241, 0.15) 0%, transparent 50%),
                radial-gradient(ellipse at 80% 100%, rgba(34, 211, 238, 0.1) 0%, transparent 50%);
        }

        .container {
            max-width: 1400px;
            margin: 0 auto;
            padding: 2rem;
        }

        /* Header */
        header {
            text-align: center;
            margin-bottom: 3rem;
            padding: 3rem 0;
            position: relative;
        }

        header::after {
            content: '';
            position: absolute;
            bottom: 0;
            left: 50%;
            transform: translateX(-50%);
            width: 200px;
            height: 1px;
            background: linear-gradient(90deg, transparent, var(--primary), transparent);
        }

        h1 {
            font-size: 3rem;
            font-weight: 800;
            margin-bottom: 0.5rem;
            background: linear-gradient(135deg, #fff 0%, var(--primary-light) 50%, var(--accent) 100%);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            background-clip: text;
            letter-spacing: -0.02em;
        }

        .subtitle {
            color: var(--text-muted);
            font-size: 1.1rem;
            margin-bottom: 1.5rem;
        }

        /* Stats */
        .stats {
            display: flex;
            justify-content: center;
            gap: 1.5rem;
            margin-top: 1.5rem;
            flex-wrap: wrap;
        }

        .stat {
            background: var(--bg-glass);
            backdrop-filter: blur(10px);
            padding: 1rem 2rem;
            border-radius: 16px;
            border: 1px solid var(--border);
            display: flex;
            align-items: center;
            gap: 0.75rem;
        }

        .stat-icon {
            width: 40px;
            height: 40px;
            border-radius: 10px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 1.25rem;
        }

        .stat-icon.purple { background: rgba(99, 102, 241, 0.2); }
        .stat-icon.cyan { background: rgba(34, 211, 238, 0.2); }
        .stat-icon.pink { background: rgba(244, 114, 182, 0.2); }

        .stat-value {
            font-size: 1.75rem;
            font-weight: 700;
            background: linear-gradient(135deg, var(--text), var(--primary-light));
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
        }

        .stat-label {
            font-size: 0.8rem;
            color: var(--text-muted);
            text-transform: uppercase;
            letter-spacing: 0.05em;
        }

        /* Search */
        .search-box {
            margin-bottom: 2rem;
            position: relative;
        }

        .search-input {
            width: 100%;
            padding: 1.25rem 1.5rem 1.25rem 3.5rem;
            font-size: 1rem;
            background: var(--bg-glass);
            backdrop-filter: blur(10px);
            border: 1px solid var(--border);
            border-radius: 16px;
            color: var(--text);
            transition: all 0.3s;
        }

        .search-input:focus {
            outline: none;
            border-color: var(--primary);
            box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.2);
        }

        .search-icon {
            position: absolute;
            left: 1.25rem;
            top: 50%;
            transform: translateY(-50%);
            color: var(--text-muted);
            font-size: 1.25rem;
        }

        /* Filters */
        .filters {
            display: flex;
            gap: 0.75rem;
            margin-bottom: 2rem;
            flex-wrap: wrap;
            justify-content: center;
        }

        .filter-btn {
            padding: 0.6rem 1.25rem;
            background: var(--bg-glass);
            backdrop-filter: blur(10px);
            border: 1px solid var(--border);
            border-radius: 100px;
            color: var(--text-muted);
            cursor: pointer;
            transition: all 0.3s;
            font-size: 0.875rem;
            font-weight: 500;
        }

        .filter-btn:hover {
            background: var(--bg-card-hover);
            color: var(--text);
            transform: translateY(-2px);
        }

        .filter-btn.active {
            background: linear-gradient(135deg, var(--primary), var(--primary-hover));
            border-color: transparent;
            color: white;
            box-shadow: 0 4px 15px rgba(99, 102, 241, 0.4);
        }

        /* Skills Grid */
        .skills-grid {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
            gap: 1.5rem;
        }

        .skill-card {
            background: var(--bg-card);
            border: 1px solid var(--border);
            border-radius: 20px;
            padding: 1.5rem;
            cursor: pointer;
            transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
            position: relative;
            overflow: hidden;
        }

        .skill-card::before {
            content: '';
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            height: 3px;
            background: linear-gradient(90deg, var(--primary), var(--accent));
            opacity: 0;
            transition: opacity 0.3s;
        }

        .skill-card:hover {
            transform: translateY(-4px);
            border-color: rgba(99, 102, 241, 0.3);
            box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3), var(--shadow);
        }

        .skill-card:hover::before {
            opacity: 1;
        }

        .skill-card.hidden {
            display: none;
        }

        .skill-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 1rem;
        }

        .skill-name {
            font-size: 1.1rem;
            font-weight: 600;
            color: var(--text);
            display: flex;
            align-items: center;
            gap: 0.5rem;
        }

        .skill-name::before {
            content: '✨';
            font-size: 0.9rem;
        }

        .skill-category {
            font-size: 0.7rem;
            padding: 0.3rem 0.75rem;
            border-radius: 100px;
            font-weight: 500;
            text-transform: uppercase;
            letter-spacing: 0.05em;
        }

        .skill-category.superpowers { background: rgba(139, 92, 246, 0.2); color: #a78bfa; }
        .skill-category.ui-ux { background: rgba(6, 182, 212, 0.2); color: #22d3ee; }
        .skill-category.mcp { background: rgba(16, 185, 129, 0.2); color: #34d399; }
        .skill-category.plugin { background: rgba(245, 158, 11, 0.2); color: #fbbf24; }
        .skill-category.marketplace { background: rgba(236, 72, 153, 0.2); color: #f472b6; }
        .skill-category.custom { background: rgba(59, 130, 246, 0.2); color: #60a5fa; }
        .skill-category.other { background: rgba(161, 161, 170, 0.2); color: #a1a1aa; }

        .skill-description {
            color: var(--text-muted);
            font-size: 0.9rem;
            margin-bottom: 1rem;
            line-height: 1.5;
            display: -webkit-box;
            -webkit-line-clamp: 2;
            -webkit-box-orient: vertical;
            overflow: hidden;
        }

        .skill-preview {
            font-size: 0.8rem;
            color: var(--text-muted);
            background: rgba(0, 0, 0, 0.3);
            padding: 0.75rem 1rem;
            border-radius: 10px;
            line-height: 1.4;
            max-height: 60px;
            overflow: hidden;
            font-family: 'JetBrains Mono', monospace;
        }

        /* Modal */
        .modal-overlay {
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: rgba(0, 0, 0, 0.85);
            backdrop-filter: blur(10px);
            display: none;
            justify-content: center;
            align-items: center;
            z-index: 1000;
            padding: 2rem;
            animation: fadeIn 0.2s ease;
        }

        @keyframes fadeIn {
            from { opacity: 0; }
            to { opacity: 1; }
        }

        .modal-overlay.active {
            display: flex;
        }

        .modal {
            background: var(--bg-card);
            border-radius: 24px;
            max-width: 900px;
            width: 100%;
            max-height: 85vh;
            overflow: hidden;
            display: flex;
            flex-direction: column;
            border: 1px solid var(--border);
            box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
            animation: slideUp 0.3s ease;
        }

        @keyframes slideUp {
            from { transform: translateY(20px); opacity: 0; }
            to { transform: translateY(0); opacity: 1; }
        }

        .modal-header {
            padding: 1.5rem 2rem;
            border-bottom: 1px solid var(--border);
            display: flex;
            justify-content: space-between;
            align-items: center;
            background: linear-gradient(180deg, rgba(99, 102, 241, 0.1), transparent);
        }

        .modal-title {
            font-size: 1.5rem;
            font-weight: 700;
            display: flex;
            align-items: center;
            gap: 0.75rem;
        }

        .modal-title::before {
            content: '⚡';
        }

        .modal-close {
            background: rgba(255, 255, 255, 0.1);
            border: none;
            color: var(--text-muted);
            font-size: 1.5rem;
            cursor: pointer;
            padding: 0.5rem;
            line-height: 1;
            border-radius: 10px;
            transition: all 0.2s;
            width: 40px;
            height: 40px;
            display: flex;
            align-items: center;
            justify-content: center;
        }

        .modal-close:hover {
            background: rgba(255, 255, 255, 0.2);
            color: var(--text);
        }

        .modal-body {
            padding: 0;
            overflow-y: auto;
            flex: 1;
        }

        /* Key Info Section */
        .key-info {
            padding: 1.5rem 2rem;
            background: linear-gradient(135deg, rgba(99, 102, 241, 0.15), rgba(34, 211, 238, 0.1));
            border-bottom: 1px solid var(--border);
        }

        .key-info h3 {
            font-size: 0.8rem;
            text-transform: uppercase;
            letter-spacing: 0.1em;
            color: var(--primary-light);
            margin-bottom: 1rem;
        }

        .key-info p {
            color: var(--text-muted);
            font-size: 0.95rem;
            line-height: 1.6;
        }

        .key-points {
            display: flex;
            flex-wrap: wrap;
            gap: 0.5rem;
            margin-top: 1rem;
        }

        .key-point {
            background: rgba(99, 102, 241, 0.2);
            border: 1px solid rgba(99, 102, 241, 0.3);
            padding: 0.4rem 0.8rem;
            border-radius: 8px;
            font-size: 0.8rem;
            color: var(--primary-light);
        }

        /* Modal Content */
        .modal-content {
            padding: 2rem;
            font-size: 0.9rem;
            line-height: 1.8;
        }

        .modal-content h1 {
            font-size: 1.5rem;
            margin-bottom: 1rem;
            color: var(--text);
        }

        .modal-content h2, .modal-content h3 {
            color: var(--text);
            margin-top: 1.5rem;
            margin-bottom: 0.75rem;
            font-weight: 600;
        }

        .modal-content h2 {
            font-size: 1.2rem;
            color: var(--primary-light);
            padding-bottom: 0.5rem;
            border-bottom: 1px solid var(--border);
        }

        .modal-content h3 {
            font-size: 1rem;
        }

        .modal-content p {
            color: var(--text-muted);
            margin-bottom: 1rem;
        }

        .modal-content code.inline {
            background: rgba(0, 0, 0, 0.4);
            padding: 0.2rem 0.5rem;
            border-radius: 6px;
            font-size: 0.85em;
            font-family: 'JetBrains Mono', monospace;
            color: var(--accent);
        }

        .modal-content pre.code-block {
            background: #0d0d0d;
            border: 1px solid var(--border);
            padding: 1rem;
            border-radius: 12px;
            overflow-x: auto;
            margin: 1rem 0;
        }

        .modal-content pre code {
            font-family: 'JetBrains Mono', monospace;
            font-size: 0.85rem;
            color: var(--text-muted);
        }

        .modal-content ul {
            margin-left: 1.5rem;
            margin-bottom: 1rem;
        }

        .modal-content li {
            color: var(--text-muted);
            margin-bottom: 0.5rem;
            position: relative;
        }

        .modal-content li::marker {
            color: var(--primary);
        }

        .modal-content ul.important-list li {
            color: var(--text);
            font-weight: 500;
        }

        .modal-content li.important {
            color: var(--primary-light);
            font-weight: 500;
        }

        .modal-content strong {
            color: var(--text);
            font-weight: 600;
        }

        .modal-content blockquote {
            border-left: 4px solid var(--primary);
            padding-left: 1rem;
            margin: 1rem 0;
            color: var(--text-muted);
            font-style: italic;
        }

        .modal-content a {
            color: var(--primary-light);
            text-decoration: none;
        }

        .modal-content a:hover {
            text-decoration: underline;
        }

        .modal-footer {
            padding: 1rem 2rem;
            border-top: 1px solid var(--border);
            display: flex;
            justify-content: space-between;
            align-items: center;
            background: var(--bg);
        }

        .skill-path {
            font-size: 0.75rem;
            color: var(--text-muted);
            word-break: break-all;
            font-family: 'JetBrains Mono', monospace;
        }

        .copy-btn {
            padding: 0.6rem 1.25rem;
            background: linear-gradient(135deg, var(--primary), var(--primary-hover));
            border: none;
            border-radius: 10px;
            color: white;
            cursor: pointer;
            font-size: 0.875rem;
            font-weight: 500;
            transition: all 0.2s;
        }

        .copy-btn:hover {
            transform: translateY(-2px);
            box-shadow: 0 4px 15px rgba(99, 102, 241, 0.4);
        }

        .tab-buttons {
            display: flex;
            gap: 0.5rem;
            padding: 1rem 2rem;
            border-bottom: 1px solid var(--border);
            background: var(--bg);
        }

        .tab-btn {
            padding: 0.5rem 1rem;
            background: transparent;
            border: 1px solid var(--border);
            border-radius: 8px;
            color: var(--text-muted);
            cursor: pointer;
            font-size: 0.85rem;
            transition: all 0.2s;
        }

        .tab-btn:hover {
            background: var(--bg-card-hover);
        }

        .tab-btn.active {
            background: var(--primary);
            border-color: var(--primary);
            color: white;
        }

        @media (max-width: 768px) {
            .skills-grid {
                grid-template-columns: 1fr;
            }

            .container {
                padding: 1rem;
            }

            h1 {
                font-size: 2rem;
            }

            .stats {
                flex-direction: column;
                align-items: center;
            }

            .modal-overlay {
                padding: 1rem;
            }
        }
    </style>
</head>
<body>
    <div class="container">
        <header>
            <h1>Claude Code Skills</h1>
            <p class="subtitle">探索与管理你的 AI 助手技能扩展</p>
            <div class="stats">
                <div class="stat">
                    <div class="stat-icon purple">🎯</div>
                    <div>
                        <div class="stat-value" id="totalCount">0</div>
                        <div class="stat-label">总 Skills</div>
                    </div>
                </div>
                <div class="stat">
                    <div class="stat-icon cyan">📦</div>
                    <div>
                        <div class="stat-value" id="categoryCount">0</div>
                        <div class="stat-label">分类数</div>
                    </div>
                </div>
                <div class="stat">
                    <div class="stat-icon pink">⭐</div>
                    <div>
                        <div class="stat-value" id="pluginCount">0</div>
                        <div class="stat-label">插件数</div>
                    </div>
                </div>
            </div>
        </header>

        <div class="search-box">
            <span class="search-icon">🔍</span>
            <input type="text" class="search-input" id="searchInput" placeholder="搜索 skills... (输入名称或描述关键词)">
        </div>

        <div class="filters" id="filters">
            <button class="filter-btn active" data-category="all">全部</button>
        </div>

        <div class="skills-grid" id="skillsGrid"></div>
    </div>

    <!-- Modal -->
    <div class="modal-overlay" id="modalOverlay">
        <div class="modal">
            <div class="modal-header">
                <h2 class="modal-title" id="modalTitle"></h2>
                <button class="modal-close" id="modalClose">✕</button>
            </div>
            <div class="tab-buttons">
                <button class="tab-btn active" data-tab="overview">概述</button>
                <button class="tab-btn" data-tab="details">详细</button>
            </div>
            <div class="modal-body">
                <div class="key-info" id="keyInfo">
                    <h3>📋 快速了解</h3>
                    <p id="overviewText"></p>
                    <div class="key-points" id="keyPoints"></div>
                </div>
                <div class="modal-content" id="modalContent"></div>
            </div>
            <div class="modal-footer">
                <span class="skill-path" id="modalPath"></span>
                <button class="copy-btn" id="copyBtn">复制内容</button>
            </div>
        </div>
    </div>

    <script>
        // 从 Base64 解码数据（支持 UTF-8）
        const skillsBase64 = "${skillsJSON}";

        function decodeBase64UTF8(base64) {
            const binaryString = atob(base64);
            const bytes = new Uint8Array(binaryString.length);
            for (let i = 0; i < binaryString.length; i++) {
                bytes[i] = binaryString.charCodeAt(i);
            }
            return new TextDecoder('utf-8').decode(bytes);
        }

        const skills = JSON.parse(decodeBase64UTF8(skillsBase64));

        // 分类统计
        const categories = {};
        const plugins = new Set();
        skills.forEach(s => {
            categories[s.category] = (categories[s.category] || 0) + 1;
            plugins.add(s.path.split('/').slice(-4, -1).join('/'));
        });

        document.getElementById('totalCount').textContent = skills.length;
        document.getElementById('categoryCount').textContent = Object.keys(categories).length;
        document.getElementById('pluginCount').textContent = plugins.size;

        // 渲染分类按钮
        const filtersEl = document.getElementById('filters');
        Object.keys(categories).sort().forEach(cat => {
            const btn = document.createElement('button');
            btn.className = 'filter-btn';
            btn.dataset.category = cat;
            btn.textContent = cat + ' (' + categories[cat] + ')';
            filtersEl.appendChild(btn);
        });

        // 渲染 skills
        const gridEl = document.getElementById('skillsGrid');

        function renderSkills(filteredSkills) {
            gridEl.innerHTML = '';
            filteredSkills.forEach(skill => {
                const card = document.createElement('div');
                card.className = 'skill-card';
                card.innerHTML = \`
                    <div class="skill-header">
                        <span class="skill-name">\${skill.name}</span>
                        <span class="skill-category \${skill.category}">\${skill.category}</span>
                    </div>
                    <p class="skill-description">\${skill.description}</p>
                    <div class="skill-preview">\${skill.preview}</div>
                \`;
                card.addEventListener('click', () => openModal(skill));
                gridEl.appendChild(card);
            });
        }

        renderSkills(skills);

        // 搜索功能
        const searchInput = document.getElementById('searchInput');
        searchInput.addEventListener('input', (e) => {
            const query = e.target.value.toLowerCase();
            const filtered = skills.filter(s =>
                s.name.toLowerCase().includes(query) ||
                (s.description && s.description.toLowerCase().includes(query))
            );
            renderSkills(filtered);
        });

        // 分类过滤
        let activeCategory = 'all';
        filtersEl.addEventListener('click', (e) => {
            if (e.target.classList.contains('filter-btn')) {
                document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                activeCategory = e.target.dataset.category;

                const query = searchInput.value.toLowerCase();
                const filtered = skills.filter(s => {
                    const matchesSearch = !query ||
                        s.name.toLowerCase().includes(query) ||
                        (s.description && s.description.toLowerCase().includes(query));
                    const matchesCategory = activeCategory === 'all' || s.category === activeCategory;
                    return matchesSearch && matchesCategory;
                });
                renderSkills(filtered);
            }
        });

        // Modal 功能
        const modalOverlay = document.getElementById('modalOverlay');
        const modalTitle = document.getElementById('modalTitle');
        const modalContent = document.getElementById('modalContent');
        const modalPath = document.getElementById('modalPath');
        const modalClose = document.getElementById('modalClose');
        const overviewText = document.getElementById('overviewText');
        const keyPoints = document.getElementById('keyPoints');
        let currentSkill = null;
        let activeTab = 'overview';

        function openModal(skill) {
            currentSkill = skill;
            modalTitle.textContent = skill.name;  // 保持英文原名
            modalPath.textContent = skill.path;

            // 显示关键信息（使用中文）
            overviewText.textContent = skill.descriptionCn || skill.description || '';
            keyPoints.innerHTML = '';

            // 添加使用场景标签
            const usageScenarios = [
                { keyword: 'create|build|implement|开发|创建', label: '开发实现' },
                { keyword: 'debug|test|fix|调试|测试', label: '调试测试' },
                { keyword: 'plan|design|计划|设计', label: '规划设计' },
                { keyword: 'review|verify|审查|验证', label: '审查验证' },
                { keyword: 'git|branch|分支|合并', label: '版本控制' }
            ];

            const desc = (skill.descriptionCn || skill.description || '').toLowerCase();
            usageScenarios.forEach(s => {
                if (desc.match(s.keyword)) {
                    const span = document.createElement('span');
                    span.className = 'key-point';
                    span.textContent = s.label;
                    keyPoints.appendChild(span);
                }
            });

            // 显示详细内容的 HTML
            modalContent.innerHTML = skill.fullContent;

            modalOverlay.classList.add('active');
            document.body.style.overflow = 'hidden';

            // 默认显示概述
            switchTab('overview');
        }

        function closeModal() {
            modalOverlay.classList.remove('active');
            document.body.style.overflow = '';
        }

        function switchTab(tab) {
            activeTab = tab;
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            document.querySelector(\`.tab-btn[data-tab="\${tab}"]\`).classList.add('active');

            const keyInfo = document.getElementById('keyInfo');
            const content = document.getElementById('modalContent');

            if (tab === 'overview') {
                keyInfo.style.display = 'block';
                content.style.display = 'none';
            } else {
                keyInfo.style.display = 'none';
                content.style.display = 'block';
            }
        }

        // Tab 切换
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', () => switchTab(btn.dataset.tab));
        });

        modalClose.addEventListener('click', closeModal);
        modalOverlay.addEventListener('click', (e) => {
            if (e.target === modalOverlay) closeModal();
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') closeModal();
        });

        // 复制功能
        document.getElementById('copyBtn').addEventListener('click', () => {
            const content = currentSkill ? currentSkill.fullContent : '';
            navigator.clipboard.writeText(content).then(() => {
                const btn = document.getElementById('copyBtn');
                btn.textContent = '已复制!';
                setTimeout(() => btn.textContent = '复制内容', 2000);
            });
        });
    </script>
</body>
</html>`;
}

// 主程序
const skillFiles = findSkillFiles(SKILLS_DIR);
const skills = skillFiles
    .map(parseSkill)
    .filter(s => s !== null);

const html = generateHTML(skills);
fs.writeFileSync(OUTPUT_FILE, html);

console.log('Done! Generated:', OUTPUT_FILE);
console.log('Total skills:', skills.length);
