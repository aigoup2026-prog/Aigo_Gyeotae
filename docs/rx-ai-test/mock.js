/* 연습용 가짜 Gateway(이 컴퓨터 안에서만). 정답을 조금 틀리게 돌려줘서 시험·채점 프로그램이 제대로 세는지 봐요 */
const http = require('http'), fs = require('fs'), path = require('path'), OUT = path.join(__dirname, 'out'), truth = JSON.parse(fs.readFileSync(path.join(OUT, 'phone.json'), 'utf8'));
const by = new Map(truth.map(c => [fs.readFileSync(path.join(OUT, String(c.id).padStart(2, '0') + '.jpg')).toString('base64'), c])); let n = 0;
http.createServer((q, r) => { let b = ''; q.on('data', d => b += d).on('end', () => { const j = JSON.parse(b), c = by.get(j.messages[1].content[0].image_url.url.split(',')[1]); r.setHeader('Content-Type', 'application/json');
  if (!j.providerOptions.gateway.disallowPromptTraining || j.providerOptions.gateway.only.length !== 1) { r.statusCode = 400; return r.end('{"error":{"type":"bad"}}'); }
  if (++n === 5) { r.statusCode = 429; return r.end('{"error":{"type":"rate_limit"}}'); }
  const rows = c.rows.map((x, i) => ({ name: x.name, dose: x.dose, freq: x.freq, days: x.days, usage: x.usage, unclear: false }));
  if (c.id === 0) rows.pop();                                   /* 빠짐 1 */
  if (c.id === 1) rows[1].name = '트윈스타정 40/5mg';            /* 틀림 1(사전에 있는 다른 함량) */
  if (c.id === 2) rows[0].name = null;                          /* 못 읽음 1 */
  if (c.id === 4) rows.push({ name: '리피토정 10mg', dose: '1', freq: '1', days: '7', usage: '', unclear: false });   /* 없는 약 1 */
  r.end(JSON.stringify({ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify({ rows, more: false }) } }], usage: { prompt_tokens: 4000, completion_tokens: 600 } })); }); }).listen(8799, '127.0.0.1');
