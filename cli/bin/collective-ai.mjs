#!/usr/bin/env node
const [cmd,...rest]=process.argv.slice(2);const q=rest.join(' ').trim();
if(cmd!=='find'||!q){console.log('Usage: npx collective-ai find "free tool to make faceless videos"');process.exit(cmd?1:0)}
const r=await fetch('https://collectiveai.tools/api/recommend',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({query:q})});
if(!r.ok){console.error('Collective API error',r.status);process.exit(1)}
const d=await r.json();const rows=(d.results?.length?d.results:d.stack?.flatMap(s=>s.tools||[s.tool].filter(Boolean)))||[];
if(!rows.length){console.log('No verified match. Try https://collectiveai.tools');process.exit(0)}
for(const t of rows)console.log(`• ${t.name} — ${t.pricing||t.pricingTier||''}\n  ${t.description||''}\n  ${t.listing_url||(t.id?`https://collectiveai.tools/tools/${t.id}`:t.url||'')}`);
console.log('\nPricing checked · Rank earned — collectiveai.tools');
