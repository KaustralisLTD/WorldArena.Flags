#!/usr/bin/env node
'use strict';
// Run over an authenticated server shell. No public administration endpoint.
const fs=require('node:fs'),path=require('node:path'),news=require('./inbox-news');
const [command,file]=process.argv.slice(2);
if(!['preview','publish','withdraw','list'].includes(command))throw Error('Usage: node manage-inbox-news.js preview|publish news.json | withdraw ID | list');
if(command==='preview'||command==='publish') {
 const n=news.validate(JSON.parse(fs.readFileSync(file,'utf8')));
 for(const c of Object.values(n.copy)) {
  const p=path.join(__dirname,'public',c.imagePath);
  if(!fs.existsSync(p)||!fs.readFileSync(p).subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))throw Error('Missing PNG: '+c.imagePath);
 }
 console.log(JSON.stringify({id:n.id,apps:n.apps,minimumBuild:n.minimumBuild,languages:Object.keys(n.copy),audience:n.users||'all eligible signed-in users',startsAt:n.startsAt||null,expiresAt:n.expiresAt||null,copy:n.copy.en},null,2));
 if(command==='publish') { const {db}=require('./db');require('./notification-inbox').initialize(db);news.publish(db,n);db.close();console.log('Published. Delivered on next compatible inbox refresh; no push sent.'); }
} else {
 const {db}=require('./db');require('./notification-inbox').initialize(db);news.initialize(db);
 if(command==='withdraw')news.withdraw(db,file);
 else console.log(JSON.stringify(db.prepare('SELECT id,published_at,withdrawn_at FROM inbox_news ORDER BY published_at DESC').all(),null,2));
 db.close();
}
