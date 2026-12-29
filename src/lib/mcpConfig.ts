export function mcpSlug(name:string,id?:string){return (id||name).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'mcp-server'}
export function mcpConfig(server:{name:string;id?:string;url?:string;githubUrl?:string;language?:{name?:string}|string}){
 const slug=mcpSlug(server.name,server.id); const lang=typeof server.language==='string'?server.language:server.language?.name||'';
 let entry:any;
 if(server.url&&/^https?:\/\//.test(server.url)&&!server.url.includes('github.com')) entry={url:server.url};
 else if(server.githubUrl){const repo=server.githubUrl.replace(/\/$/,'').replace('https://github.com/','');
  entry=/python/i.test(lang)?{command:'uvx',args:['--from',`git+https://github.com/${repo}`,slug]}:{command:'npx',args:['-y',`github:${repo}`]};}
 else entry={command:'npx',args:['-y',slug]};
 return JSON.stringify({mcpServers:{[slug]:entry}},null,2);
}
