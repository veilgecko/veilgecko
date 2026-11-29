/* Public settings. The contract address is shown on the site as soon as it is filled in. */
(function (root) {
  root.VG_CONFIG = {
    contractAddress: '',
    holderMin: 1000000,
    proMin: 5000000,
    pons: '',
    x: 'https://x.com/veilgecko',
    telegram: ''
  };
})(typeof window !== 'undefined' ? window : globalThis);
