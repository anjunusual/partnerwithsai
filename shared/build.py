import re, sys, pathlib, shutil
base = pathlib.Path(sys.argv[1])
snippet = (base/'cloudflare/shared/form-snippet.js').read_text(encoding='utf-8')
cfg = {
 'chad': dict(btn='Find My Constraint →',
   attrs='data-redirect="https://constraint.cbb.services/talk?email={email}&amp;name={name}"'),
 'mayumi': dict(btn='Send Me the Workbook',
   attrs='data-success="&lt;h3 style=\'margin-bottom:8px\'&gt;Check your inbox!&lt;/h3&gt;&lt;p style=\'color:#2F2A33;margin:0\'&gt;Your workbook is on its way. If you don\'t see it in a few minutes, check your promotions or spam folder.&lt;/p&gt;"'),
}
for name, c in cfg.items():
    src = (base/f'{name}-landing-page-ghl.html').read_text(encoding='utf-8')
    form = f'''<form id="optin-form" {c['attrs']} novalidate>
      <label for="fn">First name</label>
      <input id="fn" name="first_name" type="text" autocomplete="given-name" placeholder="Your first name" required>
      <label for="em">Email</label>
      <input id="em" name="email" type="email" autocomplete="email" placeholder="you@business.com" required>
      <input name="website" type="text" tabindex="-1" autocomplete="off" style="position:absolute;left:-9999px" aria-hidden="true">
      <button type="submit" class="btn">{c['btn']}</button>
      <div class="form-msg" role="alert" style="color:#c0392b;font-size:14px;margin-top:10px;text-align:center"></div>
    </form>'''
    out, n = re.subn(r'\s*<iframe src="https://api\.leadconnectorhq\.com/widget/form/[^>]*></iframe>\s*<script src="https://link\.msgsndr\.com/js/form_embed\.js"></script>', '\n    '+form, src)
    assert n == 1, name
    # GHL-only wrapper CSS is harmless but not needed on Cloudflare
    out = out.replace('.c-section>.inner,.c-row,.c-column{padding:0!important;margin:0!important;max-width:none!important}\n', '')
    out = out.replace('</body>', snippet + '\n</body>', 1)
    d = base/'cloudflare'/name
    (d/'functions/api').mkdir(parents=True, exist_ok=True)
    (d/'public').mkdir(exist_ok=True); (d/'public/index.html').write_text(out, encoding='utf-8')
    shutil.copy(base/'cloudflare/shared/optin.js', d/'functions/api/optin.js')
    shutil.copy(base/'cloudflare/shared/config.js', d/'functions/api/config.js')
    print(name, 'ok', len(out))
