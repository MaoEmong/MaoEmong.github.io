import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {projects} from '../data/projects.mjs';

const expected=['pixel-office','quality-workflow','beattake','kkokkoma-beat-expedition','flowmes','ems','commerce','support-desk','ieum','video-translator','synapse','travel','langgraph-rag','haru'];
test('competition projects retain their event context and the game has one source/play entry',async()=>{
  const find=id=>projects.find(p=>p.id===id);
  assert.match(find('quality-workflow').title,/AX 인재전쟁 W03/);
  assert.match(JSON.stringify(find('quality-workflow').detail.facts),/ONLINE 1회차/);
  assert.match(JSON.stringify(find('beattake').detail.facts),/Vibe Forge 2026/);
  const game=find('kkokkoma-beat-expedition');
  assert.match(JSON.stringify(game.detail.facts),/2026 saaskr 게임 어워드/);
  assert.equal(game.repo,'kkokkoma-beat-expedition');
  assert.equal(game.demo,'https://maoemong.github.io/rhythm-hero-test/');
  assert.equal(projects.filter(p=>['rhythm-hero-test','kkokkoma-beat-expedition'].includes(p.repo)).length,1);
  const assets=JSON.parse(await fs.readFile(new URL('../data/assets.json',import.meta.url),'utf8'));
  assert.equal(assets[game.id].images.length,6);
  const html=await fs.readFile(new URL('../projects/'+game.id+'/index.html',import.meta.url),'utf8');
  for(const image of assets[game.id].images) assert(html.includes(`src="${image.path}"`));
  assert(html.includes(`href="${game.demo}"`));
  assert(html.includes(`href="${game.artbook}"`));
});
test('public catalog leads with Pixel Office and identifies BeatTake as a Vibe Forge entry',async()=>{
  assert.deepEqual(projects.map(p=>p.id),expected);
  assert.equal(projects.filter(p=>p.featured).length,10);
  const main=await fs.readFile(new URL('../index.html',import.meta.url),'utf8');
  assert.match(main, /href="\/projects\/beattake\/"[^>]*><span class="row-number">03<\/span><div class="row-content"><div class="row-heading"><h3>Vibe Forge 2026 출품작 · BeatTake<\/h3>/);
  assert.match(main, /href="\/projects\/beattake\/"[^>]*><span class="nav-number">03<\/span><span>Vibe Forge 2026 출품작 · BeatTake<\/span>/);
});
test('BeatTake shows its six Korean screenshots and Synapse links to its design preview',async()=>{
  const base = new URL('../', import.meta.url);
  const assets = JSON.parse(await fs.readFile(new URL('data/assets.json', base), 'utf8'));
  const beat = await fs.readFile(new URL('projects/beattake/index.html', base), 'utf8');
  const synapse = await fs.readFile(new URL('projects/synapse/index.html', base), 'utf8');
  assert.equal(assets.beattake.images.length, 6);
  for (const image of assets.beattake.images) {
    assert(beat.includes(`src="${image.path}"`));
  }
  assert.match(beat, /href="#screens">한국어 화면/);
  assert.match(synapse, /href="https:\/\/maoemong\.github\.io\/synapse-design-preview\/"[^>]*>디자인 미리보기/);
});
test('every selected project explains its own problem, decisions, contribution and evidence',()=>{
  for(const p of projects){
    const d=p.detail;
    assert(d,p.id+': missing detailed case study');
    assert(d.problem.length>=2,p.id);
    assert(d.architecture.length>=3,p.id);
    assert(d.journey.length>=4,p.id);
    assert(d.engineering.length>=3,p.id);
    assert(d.contribution.length>=2,p.id);
    assert(d.validation.length>=2,p.id);
    assert(d.limitations.length>=2,p.id);
    assert(d.sources.length>=3,p.id);
    assert(JSON.stringify(d).length>=2200,p.id+': description remains too short');
    for(const c of d.engineering){
      assert(c.problem&&c.choice&&c.tradeoff,p.id+': decision lacks reasoning');
      assert.match(c.source.url,/^https:\/\/github.com\/MaoEmong\//,p.id);
    }
    for(const s of [...d.sources,...d.validation]) assert.match(s.url,/^https:\/\/github.com\//,p.id);
  }
});
test('pixel office links to the release shown in its screenshots',async()=>{
  const p=projects.find(p=>p.id==='pixel-office');
  const version=new URL(p.release).pathname.split('/').at(-1).slice(1);
  const html=await fs.readFile(new URL('../projects/pixel-office/index.html',import.meta.url),'utf8');
  const assets=JSON.parse(await fs.readFile(new URL('../data/assets.json',import.meta.url),'utf8'));
  assert(p.releaseLabel.includes(version));
  assert(html.includes(`href="${p.release}"`));
  assert(html.includes(`>${p.releaseLabel} `));
  assert(assets['pixel-office'].images.length>0);
  for(const image of assets['pixel-office'].images){
    assert(image.source.includes(`/docs/screenshots/${version}/`));
    assert(image.alt.includes(version));
    assert(html.includes(`src="${image.path}"`));
  }
});
test('generated selected pages expose substantial HTML and independently downloadable PDF links',async()=>{
  const main=await fs.readFile(new URL('../index.html',import.meta.url),'utf8');
  assert.equal((main.match(/data-project /g)||[]).length,projects.length);
  for(const p of projects){
    const html=await fs.readFile(new URL('../projects/'+p.id+'/index.html',import.meta.url),'utf8');
    for(const id of ['context','features','architecture','engineering','contribution','validation','sources']){
      assert(html.includes('id="'+id+'"'),p.id+': missing section '+id);
    }
    assert(html.includes('href="/output/pdf/'+p.id+'-portfolio.pdf" download'),p.id);
    assert(html.includes(p.detail.engineering[0].choice.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')),p.id+': missing actual decision text');
  }
});
test('FlowMES separates completed development, simulated checks and remaining operating limits',async()=>{
  const p=projects.find(p=>p.id==='flowmes');
  assert.equal(p.repo,'flowmes');
  assert(p.detail.base.scope.includes('8단계 개발과 최종 검사'));
  assert(p.detail.validation[0].scope.includes('시뮬레이터'));
  assert(p.detail.validation[0].scope.includes('복구는 실패'));
  assert(p.detail.validation[2].result.includes('실제 모델을 끈 상태'));
  assert(p.detail.limitations.some(t=>t.includes('위험 2건')));
  assert(p.detail.limitations.some(t=>t.includes('가동 시간 오차')));
  const assets=JSON.parse(await fs.readFile(new URL('../data/assets.json',import.meta.url),'utf8'));
  assert.equal(assets.flowmes.images.length,6);
  for(const im of assets.flowmes.images){
    assert(im.source.startsWith('https://raw.githubusercontent.com/MaoEmong/flowmes/'));
    assert(im.alt.includes('시연 데이터'));
    assert.equal(im.width,1440);
  }
});
