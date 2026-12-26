/* 카드 등록 뒤 이것 하나만: node docs/rx-ai-test/all.js  (연습: node docs/rx-ai-test/all.js mock)
   ① 가장 싼 모델로 1장만 보내 막히지 않는지 확인 ② 후보 4개를 함께 30장씩 ③ 채점. 모두 더해도 한도 2.2달러 */
const { spawnSync, spawn } = require('child_process'), path = require('path'), mock = process.argv[2] === 'mock', env = Object.assign({}, process.env, mock ? { RX_MOCK: '1' } : {});
if (!mock) delete env.RX_MOCK;
const f = n => path.join(__dirname, n), M = [['openai/gpt-5.4-nano', 'openai', 0.3], ['openai/gpt-4.1-mini', 'openai', 0.3], ['openai/gpt-5-mini', 'azure', 0.3], ['openai/gpt-5.2', 'openai', 1.3]];
(async () => {
  const srv = mock && spawn('node', [f('mock.js')], { stdio: 'ignore' }); if (srv) await new Promise(r => setTimeout(r, 700));
  try {
    console.log('① 1장 확인'); const t = spawnSync('node', [f('gpt.js'), M[0][0], 1, M[0][1], 0.05], { env, encoding: 'utf8' }); console.log(t.stdout.trim(), t.stderr.trim().slice(0, 300));
    if (t.status !== 0 || !/실패 0/.test(t.stdout)) { console.log('막혔어요. 여기서 멈춰요.'); process.exitCode = 1; return; }
    console.log('② 30장'); await Promise.all(M.map(m => new Promise(r => spawn('node', [f('gpt.js'), m[0], 30, m[1], m[2]], { env, stdio: 'inherit' }).on('close', r))));
    console.log('③ 채점'); console.log(spawnSync('node', [f('score.js'), mock ? 'mock' : ''], { encoding: 'utf8' }).stdout);
  } finally { if (srv) srv.kill(); }
})();
