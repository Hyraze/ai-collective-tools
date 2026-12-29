import {describe,it,expect} from 'vitest';import {mcpConfig} from './mcpConfig';
describe('mcpConfig',()=>{it('remote url',()=>{expect(mcpConfig({name:'X',id:'x',url:'https://x.dev/mcp'})).toContain('"url": "https://x.dev/mcp"')});it('github npx',()=>{expect(mcpConfig({name:'a/b',id:'a-b',githubUrl:'https://github.com/a/b'})).toContain('github:a/b')})});
