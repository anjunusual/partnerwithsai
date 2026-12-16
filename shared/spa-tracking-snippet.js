<script>
/* Partner with Sai tracking for partner apps we host as-is (e.g. Andie's quiz).
   The app keeps its own back end. This only adds the Meta Pixel and copies the
   sign-up to /api/optin (Conversions API + lead copy) when the app captures name + email. */
(function () {
  fetch('/api/config').then(r => r.json()).then(c => {
    if (!c.pixelId) return;
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
    fbq('init', c.pixelId); fbq('track', 'PageView');
  }).catch(() => {});

  const qs = new URLSearchParams(location.search);
  const cookie = n => (document.cookie.match('(^|; )' + n + '=([^;]*)') || [])[2] || '';
  if (qs.get('fbclid') && !cookie('_fbc')) {
    document.cookie = '_fbc=fb.1.' + Date.now() + '.' + qs.get('fbclid') + ';path=/;max-age=7776000;SameSite=Lax';
  }
  const utm = {}; ['utm_source','utm_medium','utm_campaign','utm_content','utm_term'].forEach(k => { if (qs.get(k)) utm[k] = qs.get(k); });
  try { if (Object.keys(utm).length) sessionStorage.setItem('pws_utm', JSON.stringify(utm)); } catch {}

  // The app calls its "notify-new-contact" function with event "start" once it has the
  // first name and email. Mirror that one call; never change or block the app's own request.
  const sent = new Set();
  const origFetch = window.fetch;
  window.fetch = function (input, init) {
    try {
      const url = typeof input === 'string' ? input : (input && input.url) || '';
      if (url.includes('/functions/v1/notify-new-contact') && init && typeof init.body === 'string') {
        const b = JSON.parse(init.body);
        if (b.event === 'start' && b.email && !sent.has(b.email)) {
          sent.add(b.email);
          let u = utm; try { u = JSON.parse(sessionStorage.getItem('pws_utm') || '{}'); } catch {}
          const eventId = (crypto.randomUUID && crypto.randomUUID()) || String(Date.now()) + Math.random();
          origFetch('/api/optin', { method: 'POST', headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ first_name: b.firstName || '', email: b.email, event_id: eventId, page_url: location.href, utm: u,
              fbclid: qs.get('fbclid') || '', fbp: cookie('_fbp'), fbc: cookie('_fbc') }) }).catch(() => {});
          if (window.fbq) fbq('track', 'Lead', {}, { eventID: eventId });
        }
      }
    } catch {}
    return origFetch.apply(this, arguments);
  };
})();
</script>
