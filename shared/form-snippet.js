<script>
(function () {
  // Meta Pixel (browser side), loaded only if a Pixel ID is configured in Cloudflare.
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

  const form = document.getElementById('optin-form');
  if (!form) return;
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const btn = form.querySelector('button'), msg = form.querySelector('.form-msg');
    const label = btn.textContent;
    btn.disabled = true; btn.textContent = 'Sending…'; msg.textContent = '';
    const data = Object.fromEntries(new FormData(form));
    const eventId = (crypto.randomUUID && crypto.randomUUID()) || String(Date.now()) + Math.random();
    const utm = {}; ['utm_source','utm_medium','utm_campaign','utm_content','utm_term'].forEach(k => { if (qs.get(k)) utm[k] = qs.get(k); });
    try {
      const r = await fetch('/api/optin', { method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...data, event_id: eventId, page_url: location.href, utm,
          fbclid: qs.get('fbclid') || '', gclid: qs.get('gclid') || '', fbp: cookie('_fbp'), fbc: cookie('_fbc') }) });
      if (!r.ok) throw new Error();
      if (window.fbq) fbq('track', 'Lead', {}, { eventID: eventId }); // same id as server event, so Meta de-duplicates
      const redirect = form.dataset.redirect;
      if (redirect) {
        location.href = redirect.replace('{email}', encodeURIComponent(data.email)).replace('{name}', encodeURIComponent(data.first_name));
      } else {
        form.innerHTML = form.dataset.success;
      }
    } catch {
      msg.textContent = 'Something went wrong. Please try again.';
      btn.disabled = false; btn.textContent = label;
    }
  });
})();
</script>
