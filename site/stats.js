(function () {
  const { api } = window.VG, $ = s => document.querySelector(s), n = v => Number(v).toLocaleString('en-US', { maximumFractionDigits: 0 });
  async function load() {
    try {
      const s = await api('/api/stats');
      $('#s-today').textContent = n(s.asksToday); $('#s-total').textContent = n(s.asksTotal); $('#s-ai').textContent = s.aiAllowanceUsedPct + '%';
      $('#s-api').textContent = n(s.apiCallsTotal || 0); $('#s-veiled').textContent = n(Object.values(s.veiledByApi || {}).reduce((a, b) => a + b, 0));
      if (s.token) {
        $('#s-supply').textContent = n(s.token.supply); $('#s-burn').textContent = n(s.token.atBurnAddress);
        $('#s-note').textContent = `Read from Robinhood Chain at block ${s.token.block} through ${new URL(s.token.rpc).host}.`;
      } else $('#s-note').textContent = 'The token does not exist yet, so there is nothing to read from the chain.';
      $('#s-time').textContent = 'Updated ' + new Date(s.time * 1000).toISOString().slice(11, 19) + ' UTC';
    } catch (e) { $('#s-time').textContent = location.protocol === 'file:' ? 'Open the online preview to see live figures.' : e.message; }
  }
  load(); setInterval(load, 30000);
})();
