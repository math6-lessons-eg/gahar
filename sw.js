const SHELL = 'gshell-vgshell-vgshell-v1844';
const VIDS = 'gv-videos';
const ASSETS = ['./', './index.html', './app.js', './style.css', './theme-v2.css', './routes-map.js', './theme-v2.js', './data.json',
  './pages.json', './unit-titles.json', './search-text.json', './videos.json', './form-videos.json', './units.json', './data/unit-pol.json', './ip.json', './rm.json', './field.json', './lectures.json', './manifest.webmanifest',
  './icons/mr.svg','./icons/mr-512.png','./icons/rsk.svg','./icons/rsk-512.png','./icons/ovr.svg','./icons/ovr-512.png','./logo-mark.png', './logo-full-256.png', './logo-psd.png', './favicon.png', './icon-192.png', './icon-512.png', './icon-512-maskable.png', './apple-touch-icon.png', './version.js',
  './fonts/cairo-arabic.woff2', './fonts/cairo-latin.woff2', './thumbs/ep100.webp', './thumbs/ep101.webp', './thumbs/ep102.webp', './thumbs/ep103.webp', './thumbs/ep104.webp', './thumbs/ep105.webp', './thumbs/ep106.webp', './thumbs/ep107.webp', './thumbs/ep108.webp', './thumbs/ep109.webp', './thumbs/ep110.webp', './thumbs/ep111.webp', './thumbs/ep112.webp', './thumbs/ep113.webp', './thumbs/ep114.webp', './thumbs/ep115.webp', './thumbs/ep116.webp', './thumbs/ep117.webp', './thumbs/ep118.webp', './thumbs/ep119.webp', './thumbs/ep120.webp', './thumbs/ep121.webp', './thumbs/ep122.webp', './thumbs/ep123.webp', './thumbs/ep124.webp', './thumbs/ep125.webp', './thumbs/ep126.webp', './thumbs/ep127.webp', './thumbs/ep128.webp', './thumbs/ep129.webp', './thumbs/ep130.webp', './thumbs/ep131.webp', './thumbs/ep132.webp', './thumbs/ep133.webp', './thumbs/ep134.webp', './thumbs/ep135.webp', './thumbs/ep136.webp', './thumbs/ep137.webp', './thumbs/ep138.webp', './thumbs/ep96.webp', './thumbs/ep97.webp', './thumbs/ep98.webp', './thumbs/ep99.webp', './thumbs/u-CAI.webp', './thumbs/u-CAI01.webp', './thumbs/u-CAI02.webp', './thumbs/u-CAI03.webp', './thumbs/u-CAI04.webp', './thumbs/u-CAI05.webp', './thumbs/u-CAI06.webp', './thumbs/u-CAI07.webp', './thumbs/u-CAI08.webp', './thumbs/u-IMT.webp', './thumbs/u-IMT01.webp', './thumbs/u-IMT02.webp', './thumbs/u-IMT03.webp', './thumbs/u-IMT04.webp', './thumbs/u-IMT05.webp', './thumbs/u-IMT06.webp', './thumbs/u-IMT07.webp', './thumbs/u-IMT08.webp', './thumbs/u-IMT09.webp', './thumbs/u-IMT10.webp', './thumbs/u-IMT11.webp', './thumbs/u-IMT12.webp', './thumbs/u-IPC.webp', './thumbs/u-IPC01.webp', './thumbs/u-IPC02.webp', './thumbs/u-IPC03.webp', './thumbs/u-IPC04.webp', './thumbs/u-IPC05.webp', './thumbs/u-IPC06.webp', './thumbs/u-IPC07.webp', './thumbs/u-IPC08.webp', './thumbs/u-IPC09.webp', './thumbs/u-OGM.webp', './thumbs/u-OGM01.webp', './thumbs/u-OGM02.webp', './thumbs/u-OGM03.webp', './thumbs/u-OGM04.webp', './thumbs/u-OGM05.webp', './thumbs/u-OGM06.webp', './thumbs/u-OGM07.webp', './thumbs/u-OGM08.webp', './thumbs/u-OGM09.webp', './thumbs/u-OGM10.webp', './thumbs/u-OGM11.webp', './thumbs/u-OGM12.webp', './thumbs/u-OGM13.webp', './thumbs/u-QPI.webp', './thumbs/u-QPI01.webp', './thumbs/u-QPI02.webp', './thumbs/u-QPI03.webp', './thumbs/u-QPI04.webp', './thumbs/u-QPI05.webp', './thumbs/u-QPI06.webp', './thumbs/u-QPI07.webp', './thumbs/u-QPI08.webp', './thumbs/u-WFM.webp', './thumbs/u-WFM01.webp', './thumbs/u-WFM02.webp', './thumbs/u-WFM03.webp', './thumbs/u-WFM04.webp', './thumbs/u-WFM05.webp', './thumbs/u-WFM06.webp', './thumbs/u-WFM07.webp', './thumbs/u-WFM08.webp','./thumbs/ep139.webp','./thumbs/ep140.webp','./thumbs/ep141.webp','./thumbs/ep142.webp','./thumbs/ep143.webp','./thumbs/ep144.webp','./thumbs/ep145.webp','./thumbs/ep146.webp','./thumbs/ep147.webp','./thumbs/ep148.webp','./thumbs/ep149.webp','./thumbs/ep150.webp','./thumbs/ep151.webp','./thumbs/ep152.webp','./thumbs/ep153.webp','./thumbs/ep154.webp','./thumbs/ep155.webp','./thumbs/ep156.webp','./thumbs/ep157.webp','./thumbs/ep158.webp','./thumbs/ep159.webp','./thumbs/ep160.webp','./thumbs/ep161.webp','./thumbs/ep162.webp','./thumbs/ep163.webp','./thumbs/ep164.webp','./thumbs/ep165.webp','./thumbs/ep166.webp','./thumbs/ep167.webp','./thumbs/ep168.webp','./thumbs/ep169.webp','./thumbs/ep170.webp','./thumbs/ep171.webp','./thumbs/ep172.webp','./thumbs/ep173.webp','./thumbs/ep174.webp','./thumbs/ep175.webp','./thumbs/ep176.webp','./thumbs/ep177.webp','./thumbs/ep178.webp','./thumbs/ep179.webp','./thumbs/ep180.webp','./thumbs/ep181.webp','./thumbs/ep182.webp','./thumbs/ep183.webp','./thumbs/ep184.webp','./thumbs/ep185.webp','./thumbs/ep186.webp','./thumbs/ep187.webp','./thumbs/ep188.webp','./thumbs/ep189.webp','./thumbs/ep190.webp','./thumbs/ep191.webp','./thumbs/ep192.webp','./thumbs/ep193.webp','./thumbs/ep194.webp','./thumbs/ep195.webp','./thumbs/ep196.webp','./thumbs/ep197.webp','./thumbs/ep198.webp','./thumbs/ep199.webp','./thumbs/ep200.webp','./thumbs/ep201.webp','./thumbs/ep202.webp','./thumbs/ep203.webp','./thumbs/ep204.webp','./thumbs/ep205.webp','./thumbs/ep206.webp','./thumbs/ep207.webp','./thumbs/ep208.webp','./thumbs/ep209.webp','./thumbs/ep210.webp','./thumbs/ep211.webp','./thumbs/ep212.webp','./thumbs/ep213.webp','./thumbs/ep214.webp','./thumbs/ep215.webp','./thumbs/ep216.webp','./thumbs/ep217.webp','./thumbs/ep219.webp','./thumbs/ep220.webp','./thumbs/ep221.webp','./thumbs/ep222.webp','./thumbs/ep223.webp','./thumbs/ep224.webp','./thumbs/ep225.webp','./thumbs/ep226.webp','./thumbs/ep227.webp','./thumbs/ep228.webp','./thumbs/ep229.webp','./thumbs/ep230.webp','./thumbs/ep218-p2.webp','./thumbs/ep231-p1.webp','./thumbs/ep231-p2.webp','./thumbs/ep232.webp','./thumbs/ep233.webp','./thumbs/ep234.webp','./thumbs/ep235.webp','./thumbs/ep236.webp','./thumbs/ep237.webp','./thumbs/ep238.webp','./thumbs/ep239.webp','./thumbs/ep240.webp','./thumbs/ep241.webp','./thumbs/ep242.webp','./thumbs/ep243.webp','./thumbs/ep218-p1.webp','./thumbs/ep244.webp','./thumbs/ep245.webp','./thumbs/ep246.webp','./thumbs/ep247.webp','./thumbs/ep248.webp','./thumbs/ep249.webp','./thumbs/ep250-p1.webp','./thumbs/ep250-p2.webp','./thumbs/ep251.webp','./thumbs/ep252.webp','./thumbs/ep253.webp','./thumbs/ep254.webp','./thumbs/ep255.webp','./thumbs/ep256.webp','./thumbs/ep257.webp','./thumbs/ep258.webp','./thumbs/ep259.webp','./thumbs/ep260.webp','./thumbs/ep261.webp','./thumbs/ep262.webp','./thumbs/ep263.webp','./thumbs/ep264.webp','./thumbs/ep265.webp','./thumbs/ep266.webp','./thumbs/ep267.webp','./thumbs/ep268.webp','./thumbs/ep269.webp','./thumbs/ep270.webp','./thumbs/ep271.webp','./thumbs/ep272.webp','./thumbs/ep273.webp','./thumbs/ep274.webp','./thumbs/ep275.webp','./thumbs/ep276.webp','./thumbs/ep277.webp','./thumbs/ep278.webp','./thumbs/ep279.webp','./thumbs/ep280.webp','./thumbs/ep281.webp','./thumbs/ep282.webp','./thumbs/ep283.webp','./thumbs/ep284.webp','./thumbs/ep285.webp','./thumbs/ep286.webp','./thumbs/ep287.webp','./thumbs/ep288.webp','./thumbs/ep289.webp','./thumbs/ep290.webp','./thumbs/ep291.webp','./thumbs/ep292.webp','./thumbs/ep293.webp','./thumbs/ep294.webp','./thumbs/ep295.webp','./thumbs/ep296.webp','./thumbs/ep297.webp','./thumbs/ep298.webp','./thumbs/ep299.webp','./thumbs/ep300.webp','./thumbs/ep301.webp','./thumbs/ep302.webp','./thumbs/ep303.webp','./thumbs/ep304.webp','./thumbs/ep305.webp','./thumbs/ep306.webp','./thumbs/ep307.webp','./thumbs/ep308.webp','./thumbs/ep309.webp','./thumbs/ep310.webp','./thumbs/ep311.webp','./thumbs/ep312.webp','./thumbs/ep313.webp','./thumbs/ep314.webp','./thumbs/ep315.webp','./thumbs/ep316.webp','./thumbs/ep317.webp','./thumbs/ep318.webp','./thumbs/ep319.webp','./thumbs/ep320.webp','./thumbs/ep321.webp','./thumbs/ep322.webp','./thumbs/ep323.webp','./thumbs/u-SIP03.webp','./thumbs/u-SIP04.webp','./thumbs/u-SIP05.webp','./thumbs/u-SER.webp','./thumbs/ep324.webp','./thumbs/ep328.webp','./thumbs/ep326.webp','./thumbs/ep327.webp','./thumbs/ep325.webp','./thumbs/ep329.webp','./thumbs/ep330.webp','./thumbs/ep331.webp','./thumbs/ep332.webp','./thumbs/ep333.webp','./thumbs/ep334.webp','./thumbs/ep335.webp','./thumbs/ep336.webp','./thumbs/ep337.webp','./thumbs/ep338.webp','./thumbs/ep339.webp','./thumbs/ep340.webp','./thumbs/ep341.webp','./thumbs/ep342.webp','./thumbs/ep343.webp','./thumbs/ep344.webp','./thumbs/ep345.webp','./thumbs/ep346.webp','./thumbs/ep347.webp','./thumbs/ep348.webp','./thumbs/ep349.webp','./thumbs/ep350.webp','./thumbs/ep351.webp','./thumbs/ep352.webp','./thumbs/ep353.webp','./thumbs/ep354.webp','./thumbs/ep355.webp','./thumbs/ep356.webp','./thumbs/ep357.webp','./thumbs/ep358.webp','./thumbs/ep359.webp','./thumbs/ep360.webp','./thumbs/ep361.webp','./thumbs/ep362.webp','./thumbs/ep363.webp','./thumbs/ep364.webp','./thumbs/ep365.webp','./thumbs/ep366.webp','./thumbs/ep367.webp','./thumbs/ep368.webp','./thumbs/ep369.webp','./thumbs/ep370.webp','./thumbs/ep371.webp','./thumbs/ep372.webp','./thumbs/ep373.webp','./thumbs/ep374.webp','./thumbs/ep375.webp','./thumbs/ep376.webp','./thumbs/ep377.webp','./thumbs/ep378.webp','./thumbs/ep379.webp','./thumbs/ep380.webp','./thumbs/ep381.webp','./thumbs/ep382.webp','./thumbs/ep383.webp','./thumbs/ep384.webp','./thumbs/ep385.webp','./thumbs/ep386.webp','./thumbs/ep387.webp','./thumbs/ep388.webp','./thumbs/ep389.webp','./thumbs/ep390.webp','./thumbs/ep391.webp','./thumbs/ep392.webp','./thumbs/ep393.webp','./thumbs/ep394.webp','./thumbs/ep395.webp','./thumbs/ep396.webp','./thumbs/ep397.webp','./thumbs/ep398.webp','./thumbs/ep399.webp','./thumbs/ep400.webp','./thumbs/ep401.webp','./thumbs/ep402.webp','./thumbs/ep403.webp','./thumbs/ep404.webp','./thumbs/ep405.webp','./thumbs/ep406.webp','./thumbs/ep407.webp','./thumbs/ep408.webp','./thumbs/ep409.webp','./thumbs/ep410.webp','./thumbs/ep411.webp','./thumbs/ep412.webp','./thumbs/ep413.webp','./thumbs/ep414.webp','./thumbs/ep415.webp','./thumbs/ep416.webp','./thumbs/ep417.webp','./thumbs/ep418.webp','./thumbs/ep419.webp','./thumbs/ep420.webp','./thumbs/ep421.webp','./thumbs/ep422.webp','./thumbs/ep423.webp','./thumbs/ep424.webp','./thumbs/ep425.webp','./thumbs/ep426.webp','./thumbs/ep427.webp','./thumbs/ep428.webp','./thumbs/ep429.webp','./thumbs/ep430.webp','./thumbs/ep431.webp','./thumbs/mr-intro.webp','./thumbs/ep432.webp','./thumbs/ep433.webp','./thumbs/ep434.webp','./thumbs/ep435.webp','./thumbs/ep436.webp','./thumbs/ep437.webp','./thumbs/ep438.webp','./thumbs/ep439.webp','./thumbs/ep440.webp','./thumbs/ep441.webp','./thumbs/ep442.webp','./thumbs/ep443.webp','./thumbs/ep444.webp','./thumbs/ep445.webp','./thumbs/ep446.webp','./thumbs/ep447.webp','./thumbs/ep448.webp','./thumbs/ep449.webp','./thumbs/ep450.webp','./thumbs/ep451.webp','./thumbs/ep452.webp','./thumbs/ep453.webp','./thumbs/ep454.webp','./thumbs/ep455.webp','./thumbs/ep456.webp','./thumbs/ep457.webp','./thumbs/ep458.webp','./thumbs/ep459.webp','./thumbs/ep460.webp','./thumbs/ep461.webp','./thumbs/ep462.webp','./thumbs/ep463.webp','./thumbs/ep464.webp','./thumbs/ep465.webp','./thumbs/ep466.webp','./thumbs/ep467.webp','./thumbs/ep468.webp','./thumbs/ep469.webp','./thumbs/ep470.webp','./thumbs/ep471.webp','./thumbs/ep472.webp','./thumbs/ep473.webp','./thumbs/ep474.webp','./thumbs/ep475.webp','./thumbs/ep476.webp','./thumbs/ep477.webp','./thumbs/ep478.webp','./thumbs/ep479.webp','./thumbs/ep480.webp','./thumbs/ep481.webp','./thumbs/ep482.webp','./thumbs/ep483.webp','./thumbs/ep484.webp','./thumbs/ep485.webp','./thumbs/ep486.webp','./thumbs/ep487.webp','./thumbs/ep488.webp','./thumbs/ep489.webp','./thumbs/ep490.webp','./thumbs/ep491.webp','./thumbs/ep492.webp','./thumbs/ep493.webp','./thumbs/ep494.webp','./thumbs/ep495.webp','./thumbs/ep496.webp','./thumbs/ep497.webp',
  './thumbs/ep498.webp',
  './thumbs/ep499.webp',
  './thumbs/ep500.webp',
  './thumbs/ep501.webp',
  './thumbs/ep502.webp',
  './thumbs/ep503.webp',
  './thumbs/ep504.webp',
  './thumbs/ep505.webp',
  './thumbs/ep506.webp',
  './thumbs/ep507.webp',
  './thumbs/ep508.webp',
  './thumbs/ep509.webp',
  './thumbs/ep510.webp',
  './thumbs/ep511.webp',
  './thumbs/ep512.webp',
  './thumbs/ep513.webp',
  './thumbs/ep514.webp',
  './thumbs/ep515.webp',
  './thumbs/ep516.webp',
  './thumbs/ep517.webp',
  './thumbs/ep518.webp',
  './thumbs/ep519.webp',
  './thumbs/ep520.webp',
  './thumbs/ep522.webp',
  './thumbs/ep523.webp',
  './thumbs/ep524.webp',
  './thumbs/ep525.webp',
  './thumbs/ep526.webp',
  './thumbs/ep527.webp',
  './thumbs/ep528.webp',
  './thumbs/ep529.webp',
  './thumbs/ep530.webp',
  './thumbs/ep531.webp',
  './thumbs/ep532.webp',
  './thumbs/ep533.webp',
  './thumbs/ep534.webp',
  './thumbs/ep535.webp',
  './thumbs/ep536.webp',
  './thumbs/ep537.webp',
  './thumbs/ep538.webp',
  './thumbs/ep539.webp',
  './thumbs/ep540.webp',
  './thumbs/ep541.webp',
  './thumbs/ep542.webp',
  './thumbs/ep543.webp',
  './thumbs/ep544.webp',
  './thumbs/ep545.webp',
  './thumbs/ep546.webp',
  './thumbs/ep547.webp',
  './thumbs/ep548.webp',
  './thumbs/ep549.webp',
  './thumbs/ep550.webp',
  './thumbs/ep551.webp',
  './thumbs/ep552.webp',
  './thumbs/ep553.webp',
  './thumbs/ep554.webp',
  './thumbs/ep555.webp',
  './thumbs/ep556.webp',
  './thumbs/ep557.webp',
  './thumbs/ep558.webp',
  './thumbs/ep559.webp',
  './thumbs/ep560.webp',
  './thumbs/ep561.webp',
  './thumbs/ep562.webp',
  './thumbs/ep563.webp',
  './thumbs/ep564.webp',
  './thumbs/ep565.webp',
  './thumbs/ep566.webp',
  './thumbs/ep567.webp',
  './thumbs/ep568.webp',
  './thumbs/ep569.webp',
  './thumbs/ep570.webp',
  './thumbs/ep571.webp',
  './thumbs/ep572.webp',
  './thumbs/ep573.webp',
  './thumbs/ep574.webp',
  './thumbs/ep575.webp',
  './thumbs/ep576.webp',
  './thumbs/ep578.webp',
  './thumbs/ep579.webp',
  './thumbs/ep580.webp',
  './thumbs/ep581.webp',
  './thumbs/ep582.webp',
  './thumbs/ep583.webp',
  './thumbs/ep584.webp',
  './thumbs/ep585.webp',
  './thumbs/ep577.webp',
  './thumbs/ep586.webp',
  './thumbs/ep587.webp',
  './thumbs/ep588.webp',
  './thumbs/ep589.webp',
  './thumbs/ep590.webp',
  './thumbs/ep591.webp',
  './thumbs/ep592.webp',
  './thumbs/ep593.webp',
  './thumbs/ep594.webp',
  './thumbs/ep595.webp',
  './thumbs/ep596.webp',
  './thumbs/ep597.webp',
  './thumbs/ep598.webp',
  './thumbs/ep599.webp',
  './thumbs/ep600.webp',
  './thumbs/ep601.webp',
  './thumbs/ep602.webp',
  './thumbs/ep603.webp',
  './thumbs/ep604.webp',
  './thumbs/ep605.webp',
  './thumbs/ep606.webp',
  './thumbs/ep607.webp',
  './thumbs/ep608.webp',
  './thumbs/ep609.webp',
  './thumbs/ep610.webp',
  './thumbs/ep611.webp',
  './thumbs/ep612.webp',
  './thumbs/ep613.webp',
  './thumbs/ep614.webp',
  './thumbs/ep615.webp',
  './thumbs/ep616.webp',
  './thumbs/ep617.webp',
  './thumbs/ep618.webp',
  './thumbs/ep619.webp',
  './thumbs/ep620.webp',
  './thumbs/ep621.webp',
  './thumbs/ep622.webp',
  './thumbs/ep623.webp',
  './thumbs/ep624.webp',
  './thumbs/ep625.webp',
  './thumbs/ep626.webp',
  './thumbs/ep627.webp',
  './thumbs/ep628.webp',
  './thumbs/ep629.webp',
  './thumbs/ep630.webp',
  './thumbs/ep631.webp',
  './thumbs/ep632.webp',
  './thumbs/ep633.webp',
  './thumbs/ep634.webp',
  './thumbs/ep635.webp',
  './thumbs/ep636.webp',
  './thumbs/ep637.webp',
  './thumbs/ep638.webp',
  './thumbs/ep639.webp',
  './thumbs/ep640.webp',
  './thumbs/ep641.webp',
  './thumbs/ep642.webp',
  './thumbs/ep643.webp',
  './thumbs/ep644.webp',
  './thumbs/ep645.webp',
  './thumbs/ep646.webp',
  './thumbs/ep647.webp',
  './thumbs/ep648.webp',
  './thumbs/ep649.webp',
  './thumbs/ep650.webp',
  './thumbs/ep651.webp',
  './thumbs/ep652.webp',
  './thumbs/ep653.webp',
  './thumbs/ep654.webp',
  './thumbs/ep655.webp',
  './thumbs/ep656.webp',
  './thumbs/ep657.webp',
  './thumbs/ep658.webp',
  './thumbs/ep659.webp',
  './thumbs/ep660.webp',
  './thumbs/ep661.webp',
  './thumbs/ep662.webp',
  './thumbs/ep663.webp',
  './thumbs/ep664.webp',
  './thumbs/ep665.webp',
  './thumbs/ep666.webp',
  './thumbs/ep667.webp',
  './thumbs/ep668.webp',
  './thumbs/ep669.webp',
  './thumbs/ep670.webp',
  './thumbs/ep671.webp',
  './thumbs/ep672.webp',
  './thumbs/ep673.webp',
  './thumbs/ep674.webp',
  './thumbs/ep675.webp',
  './thumbs/ep676.webp',
  './thumbs/ep677.webp',
  './thumbs/ep521.webp','./thumbs/rm-01.webp','./thumbs/rm-02.webp','./thumbs/rm-03.webp','./thumbs/rm-04.webp','./thumbs/rm-05.webp','./thumbs/rm-06.webp','./thumbs/rm-07.webp','./thumbs/rm-08.webp','./thumbs/rm-09.webp','./thumbs/rm-10.webp','./thumbs/rm-11.webp','./thumbs/rm-12.webp'];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(SHELL)
      .then(c => Promise.all(ASSETS.map(u =>
        fetch(new Request(u, { cache: 'reload' }))
          .then(r => (r && r.ok ? c.put(new Request(u), r) : null))
          .catch(() => null)
      )))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks
        .filter(k => (k.startsWith('gshell-') || k.startsWith('gv-')) && k !== SHELL && k !== VIDS)
        .map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', e => {
  const d = e.data || {};
  const port = e.ports && e.ports[0];
  if (d.t === 'cache-video' && d.url) {
    caches.open(VIDS).then(async c => {
      const hit = await c.match(d.url, { ignoreSearch: true });
      if (hit) { port && port.postMessage({ ok: true, cached: true, size: hit.headers.get('content-length') || 0 }); return; }
      const r = await fetch(d.url, { mode: 'no-cors', credentials: 'omit' });
      await c.put(d.url, r.clone());
      port && port.postMessage({ ok: true, cached: false, size: r.headers.get('content-length') || 0 });
    }).catch(err => { port && port.postMessage({ ok: false, error: String(err) }); });
    return;
  }
  if (d.t === 'uncache-video' && d.url) {
    caches.open(VIDS).then(c => c.delete(d.url)).then(() => { port && port.postMessage({ ok: true }); })
      .catch(err => { port && port.postMessage({ ok: false, error: String(err) }); });
    return;
  }
  if (d.t === 'video-cached' && d.url) {
    caches.open(VIDS).then(c => c.match(d.url, { ignoreSearch: true }))
      .then(hit => { port && port.postMessage({ ok: true, cached: !!hit }); })
      .catch(() => { port && port.postMessage({ ok: false }); });
  }
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // downloaded videos: serve from the device cache first
  if (url.pathname.endsWith('.mp4')) {
    e.respondWith(
      caches.open(VIDS).then(c => c.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req)))
    );
    return;
  }

  if (url.origin !== location.origin) return;

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then(r => {
          const cp = r.clone();
          caches.open(SHELL).then(c => c.put('./index.html', cp)).catch(() => {});
          return r;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // app files: fresh when online, cached when not
  e.respondWith(
    fetch(req)
      .then(r => {
        const cp = r.clone();
        caches.open(SHELL).then(c => c.put(req, cp)).catch(() => {});
        return r;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }))
  );
});
