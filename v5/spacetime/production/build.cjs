/* Inventory is not an authoring shortcut. Rows without approved course-specific design are explicitly pending. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
require('../../lesson-map.generated.js');
const map=globalThis.LandauV5LessonMap;
const selections=require('./designs.json');
const releases=require('../../classrooms/releases.json');
const names={plot:'二维拖动/作图',film:'原创短片',spatial:'可测量三维',slice:'切片/投影',measure:'读数/比较',reason:'推导/选择'};
const rows=Object.entries(map);
for(const [id,d] of Object.entries(selections)){
 assert.ok(map[id],id+' 未出现在课表');
 assert.ok(d.sections.length>0&&new Set(d.sections).size===d.sections.length,id+' 目标小节缺失或重复');
 for(const suffix of d.sections)assert.ok(map[id][2].some(([anchor])=>anchor==='s-'+id+'-'+suffix),id+' 原文锚点无效');
 assert.ok(d.media.length&&d.media.every(m=>m in names)&&d.media.some(m=>m!=='film'),id+' 不能只有短片');
 for(const f of ['goal','action','evidence','why','transfer'])assert.ok(typeof d[f]==='string'&&d[f].trim(),id+' 缺 '+f);
}
assert.equal(rows.length,178);
const top=['# Landau V5｜178 节课堂设计台账','',
 '逐节决定用二维、短片、三维、读数、推导或其他方式；不以素材数、特效数量或打开链接计作通过。',
 '「已拟」是核心链已写，仍不代表全课小节、学科、无障碍或线上签发。其余留空，不自动猜媒介。',
 '',`历史核心链初拟：**${Object.keys(selections).length} / 178**。整卷交付按以下记录单独统计。`,
 ...Object.values(releases).map(v=>`- [${v.title}交付与复核](${v.review})：${v.lessons} 节、${v.sections} 小节。`),
 '','| 课号 | 原文 | 核心媒体 / 暂未选 | 总小节 | 证据 |','| --- | --- | --- | ---: | --- |'];
for(const [id,[url,title,sections]] of rows){
 const rec=selections[id],published=releases[id[1]];
 top.push(`| ${id} | [${title.replaceAll('|','\\|')}](../../${url}) | ${published?'见分卷媒介与验收':rec?rec.media.map(m=>names[m]).join(' · '):'待逐课设计'} | ${sections.length} | ${published?'[整卷记录]('+published.review+')':rec?'[已拟](#'+id.toLowerCase()+')':'待写'} |`);
}
top.push('','## 已拟核心链','');
for(const [id,d] of Object.entries(selections)){
 const url=map[id][0];
 top.push('### '+id,'',
  '**对应小节：** '+d.sections.map(n=>'['+n+'](../../'+url+'#s-'+id+'-'+n+')').join('、')+'。','',
  '- **教学目标：** '+d.goal,'- **为何选这类体验：** '+d.why,'- **学生动作：** '+d.action,
  '- **可核对证据：** '+d.evidence,'- **迁移判断：** '+d.transfer,'');
}
const output=path.join(__dirname,'../../../docs/v5/CLASSROOM-DECISIONS.md');
const text=top.join('\n').trimEnd()+'\n';
if(process.argv.includes('--check'))assert.equal(fs.readFileSync(output,'utf8'),text,'课堂设计台账需重新生成');
else fs.writeFileSync(output,text);
console.log(`V5: ${rows.length} 个课堂记录，${Object.keys(selections).length} 个已拟核心链，未声称学科签发`);
