(function () {
  const { api, esc } = window.VG, { veil, unveil } = window.Shield, $ = s => document.querySelector(s);
  const SAMPLE = 'veilgecko@example.com, +1 415 555 0136, card 4242 4242 4242 4242, key sk-sampleSAMPLEsample1234, wallet 0x8ba1f109551bD432803012645Ac136ddd64DBA72';
  const say = (id, ok, text) => { const el = $(id); el.className = 'result ' + (ok ? 'ok' : 'no'); el.textContent = (ok ? 'Passed. ' : 'Not passed. ') + text; };
  const EX = [['EMAIL', 'veilgecko@example.com'], ['PHONE', '+62 812-3456-7890'], ['PHONE', '(555) 010-4477'], ['CARD', '4242 4242 4242 4242'], ['SECRET', 'sk-sampleSAMPLEsample1234'], ['SECRET', 'ghp_sampleSAMPLEsample123456'], ['SECRET', 'AKIASAMPLESAMPLE1234'], ['SECRET', '-----BEGIN PRIVATE KEY----- c2FtcGxl -----END PRIVATE KEY-----'], ['WALLET', '0x8ba1f109551bD432803012645Ac136ddd64DBA72'], ['WALLET', 'bc1qsamplesamplesamplesamplesample0000']];
  $('#ex').innerHTML = EX.map(([k, v]) => `<tr><td><a href="app.html?try=${k}">${esc(v)}</a></td><td>${esc(veil(v).text)}</td></tr>`).join('') + `<tr><td>card 4242 4242 4242 4241 (fails the checksum)</td><td>${esc(veil('card 4242 4242 4242 4241').text)}</td></tr><tr><td>John Smith, 12 Oak Street (a limit)</td><td>${esc(veil('John Smith, 12 Oak Street').text)}</td></tr>`;
  const o = location.origin;
  $('#cmd1').textContent = `mkdir vg && cd vg\ncurl -sO ${o}/shield.js -O ${o}/verifier/shield.test.mjs\nnode shield.test.mjs`;
  $('#cmd2').textContent = `curl -sO ${o}/verifier/server.mjs\nnode server.mjs ${o}`;
  $('#cmd3').textContent = `curl -sO ${o}/verifier/api.mjs\nnode api.mjs ${o}`;
  $('#v1').addEventListener('click', () => {
    let calls = 0; const f = window.fetch; window.fetch = (...a) => { calls++; return f(...a); };
    const r = veil(SAMPLE); window.fetch = f;
    $('#v1-out').textContent = r.text;
    say('#v1-res', calls === 0 && unveil(r.text, r.map) === SAMPLE && Object.keys(r.count).length === 5, `Five kinds veiled and restored. fetch calls while veiling: ${calls}. For a stronger check, go offline and press this again.`);
  });
  $('#v2').addEventListener('click', async () => {
    $('#v2-res').textContent = 'Sending an unveiled sample address…';
    try { await api('/api/ask', { messages: [{ role: 'user', content: 'Write to veilgecko@example.com' }] }); say('#v2-res', false, 'The server accepted unveiled text.'); }
    catch (e) { say('#v2-res', e.code === 'unveiled_detail', e.message); }
  });
  $('#v3').addEventListener('click', async () => {
    const a = $('#addr').value.trim(); $('#v3-out').textContent = 'Reading…';
    try { $('#v3-out').textContent = JSON.stringify(await api('/api/tier?address=' + encodeURIComponent(a)), null, 2); } catch (e) { $('#v3-out').textContent = e.message; }
  });
})();
