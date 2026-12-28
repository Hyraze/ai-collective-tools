export const GUIDES=[
{slug:'best-ai-video-tools',job:'video',category:'video',title:'Best AI Tools for Video',zhTitle:'最佳 AI 视频工具',description:'Top AI video tools ranked by community votes and views, with pricing tiers checked during review.',zhDescription:'按社区投票与浏览量排名的 AI 视频工具，定价等级经审核核查。'},
{slug:'best-ai-coding-tools',job:'code',category:'developer-tools',title:'Best AI Tools for Coding',zhTitle:'最佳 AI 编程工具',description:'Top AI coding tools ranked by community votes and views, with pricing tiers checked during review.',zhDescription:'按社区投票与浏览量排名的 AI 编程工具，定价等级经审核核查。'},
{slug:'best-ai-writing-tools',job:'writing',category:'writing',title:'Best AI Tools for Writing',zhTitle:'最佳 AI 写作工具',description:'Top AI writing tools ranked by community votes and views, with pricing tiers checked during review.',zhDescription:'按社区投票与浏览量排名的 AI 写作工具，定价等级经审核核查。'},
{slug:'best-ai-automation-tools',job:'automation',search:'automation',title:'Best AI Tools for Automation',zhTitle:'最佳 AI 自动化工具',description:'Top AI automation tools ranked by community votes and views, with pricing tiers checked during review.',zhDescription:'按社区投票与浏览量排名的 AI 自动化工具，定价等级经审核核查。'},
{slug:'best-ai-design-tools',job:'design',category:'design',title:'Best AI Tools for Design',zhTitle:'最佳 AI 设计工具',description:'Top AI design tools ranked by community votes and views, with pricing tiers checked during review.',zhDescription:'按社区投票与浏览量排名的 AI 设计工具，定价等级经审核核查。'},
{slug:'best-ai-voice-tools',job:'voice',category:'audio-speech',title:'Best AI Tools for Voice',zhTitle:'最佳 AI 语音工具',description:'Top AI voice tools ranked by community votes and views, with pricing tiers checked during review.',zhDescription:'按社区投票与浏览量排名的 AI 语音工具，定价等级经审核核查。'}];
export const guideBySlug=s=>GUIDES.find(g=>g.slug===s);
export const guideEndpoint=g=>`/api/ai-tools?limit=12&sort=popular&${g.category?`category=${g.category}`:`search=${encodeURIComponent(g.search)}`}`;
export const guideTitle=(g,locale)=>locale==='zh'?g.zhTitle:g.title;
export const guideDescription=(g,locale)=>locale==='zh'?g.zhDescription:g.description;
