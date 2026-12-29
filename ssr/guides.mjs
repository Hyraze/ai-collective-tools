export const GUIDES=[
{slug:'best-ai-video-tools',job:'video',category:'video',title:'Best AI Tools for Video',zhTitle:'最佳 AI 视频工具',description:'Top AI video tools ranked by community votes and views, with pricing tiers checked during review.',zhDescription:'按社区投票与浏览量排名的 AI 视频工具，定价等级经审核核查。'},
{slug:'best-ai-coding-tools',job:'code',category:'developer-tools',title:'Best AI Tools for Coding',zhTitle:'最佳 AI 编程工具',description:'Top AI coding tools ranked by community votes and views, with pricing tiers checked during review.',zhDescription:'按社区投票与浏览量排名的 AI 编程工具，定价等级经审核核查。'},
{slug:'best-ai-writing-tools',job:'writing',category:'writing',title:'Best AI Tools for Writing',zhTitle:'最佳 AI 写作工具',description:'Top AI writing tools ranked by community votes and views, with pricing tiers checked during review.',zhDescription:'按社区投票与浏览量排名的 AI 写作工具，定价等级经审核核查。'},
{slug:'best-ai-automation-tools',job:'automation',search:'automation',title:'Best AI Tools for Automation',zhTitle:'最佳 AI 自动化工具',description:'Top AI automation tools ranked by community votes and views, with pricing tiers checked during review.',zhDescription:'按社区投票与浏览量排名的 AI 自动化工具，定价等级经审核核查。'},
{slug:'best-ai-design-tools',job:'design',category:'design',title:'Best AI Tools for Design',zhTitle:'最佳 AI 设计工具',description:'Top AI design tools ranked by community votes and views, with pricing tiers checked during review.',zhDescription:'按社区投票与浏览量排名的 AI 设计工具，定价等级经审核核查。'},
{slug:'best-ai-voice-tools',job:'voice',category:'audio-speech',title:'Best AI Tools for Voice',zhTitle:'最佳 AI 语音工具',description:'Top AI voice tools ranked by community votes and views, with pricing tiers checked during review.',zhDescription:'按社区投票与浏览量排名的 AI 语音工具，定价等级经审核核查。'}];
const mcpGuide=(slug,title,search,desc)=>({slug,kind:'mcp',search,title,zhTitle:title,description:desc,zhDescription:desc});
const altGuide=(slug,title,search,desc)=>({slug,kind:'alternatives',search,title,zhTitle:title,description:desc,zhDescription:desc});
GUIDES.push(
mcpGuide('best-mcp-servers-for-cursor','Best MCP Servers for Cursor','developer','MCP servers developers add to Cursor, ranked by community views, each with copy-ready Claude and Cursor JSON config.'),
mcpGuide('best-mcp-servers-for-claude-desktop','Best MCP Servers for Claude Desktop','developer','MCP servers for Claude Desktop with copy-ready claude_desktop_config.json snippets on every listing.'),
mcpGuide('best-mcp-servers-for-windsurf','Best MCP Servers for Windsurf','developer','MCP servers for Windsurf, ranked by community views, with copy-ready JSON config.'),
mcpGuide('mcp-servers-for-postgresql','MCP Servers for PostgreSQL','postgres','PostgreSQL and database MCP servers for querying and inspecting your data from an agent.'),
mcpGuide('mcp-servers-for-slack','MCP Servers for Slack','slack','Slack MCP servers for reading channels and posting from Claude, Cursor and other agents.'),
mcpGuide('mcp-servers-for-github','MCP Servers for GitHub','github','GitHub MCP servers for issues, pull requests and repository work from your agent.'),
mcpGuide('mcp-servers-for-finance','MCP Servers for Finance','finance','Finance MCP servers for market data, payments and accounting workflows.'),
mcpGuide('mcp-servers-for-browser-automation','MCP Servers for Browser Automation','browser','Browser automation MCP servers for scraping, testing and web control.'),
altGuide('open-source-alternatives-to-zapier','Open-Source Alternatives to Zapier','automation','Free and open-source automation tools with pricing checked, as alternatives to Zapier.'),
altGuide('open-source-alternatives-to-midjourney','Open-Source Alternatives to Midjourney','image generator','Free and open-source image generation tools with pricing checked, as alternatives to Midjourney.'),
altGuide('open-source-alternatives-to-perplexity','Open-Source Alternatives to Perplexity','search research','Free and open-source AI search and research tools with pricing checked, as alternatives to Perplexity.'),
altGuide('zapier-pricing-and-alternatives','Zapier Pricing & Free Alternatives','automation','Zapier pricing checked against free and open-source automation alternatives.'));
export const guideBySlug=s=>GUIDES.find(g=>g.slug===s);
export const guideEndpoint=g=>g.kind==='mcp'?`/api/mcp?limit=12&sort=popular&search=${encodeURIComponent(g.search)}`:`/api/ai-tools?limit=12&sort=popular&${g.category?`category=${g.category}`:`search=${encodeURIComponent(g.search)}`}`;
export const guideItemLink=(g,item)=>g.kind==='mcp'?`/mcp-catalog/${encodeURIComponent(item.id||item._id)}`:`/tools/${encodeURIComponent(item._id)}`;
export const guideTitle=(g,locale)=>locale==='zh'?g.zhTitle:g.title;
export const guideDescription=(g,locale)=>locale==='zh'?g.zhDescription:g.description;
