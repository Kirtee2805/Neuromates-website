import re, os

# ====================================================================
# FIX 1: Remove "SCROLL ↓" text from home pages
# ====================================================================
home_files = ['index.html', 'neuromates-home.html', 'Neuro Mates _ Connected neurological care.html']
for fn in home_files:
    if not os.path.exists(fn): continue
    with open(fn, 'r', encoding='utf-8') as f:
        c = f.read()
    # Remove <div class="sc">SCROLL ↓</div> or variations
    c_new = re.sub(r'<div class="sc">\s*SCROLL\s*[↓\u2193]?\s*</div>', '', c)
    if c_new != c:
        with open(fn, 'w', encoding='utf-8') as f:
            f.write(c_new)
        print(f"Fix 1 applied: Removed SCROLL text from {fn}")
    else:
        print(f"Fix 1 check: SCROLL text not found in {fn}")

# ====================================================================
# FIX 2: Replace blurry Parkinson alert image with ultra-sharp vector/HTML mockup
# ====================================================================
whatsapp_mockup_html = '''<div class="wa-phone-mockup" role="img" aria-label="Smartphone illustration showing Neuro Mates emergency WhatsApp alert and normal-state confirmation">
  <div class="wa-phone-bezel">
    <div class="wa-phone-island"></div>
    <div class="wa-phone-screen">
      <!-- Status Bar -->
      <div class="wa-status-bar">
        <span>2:28</span>
        <div class="wa-status-icons">
          <svg width="14" height="10" viewBox="0 0 14 10" fill="currentColor"><path d="M1 9h2V7H1v2zm3 0h2V5H4v4zm3 0h2V3H7v6zm3 0h2V1h-2v8z"/></svg>
          <span style="font-size:10px;font-weight:700">4G</span>
          <svg width="18" height="10" viewBox="0 0 18 10" fill="currentColor"><rect x="1" y="1" width="13" height="8" rx="2" fill="none" stroke="currentColor" stroke-width="1.2"/><rect x="2.5" y="2.5" width="8" height="5" rx="1"/><path d="M16 3.5v3" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>
        </div>
      </div>
      <!-- WhatsApp Header -->
      <div class="wa-header">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M10 13l-5-5 5-5"/></svg>
        <div class="wa-avatar">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><path d="M12 2a10 10 0 0 0-7.7 16.4L3 22l3.8-1.2A10 10 0 1 0 12 2z"/></svg>
        </div>
        <div class="wa-contact-info">
          <div class="wa-contact-name">Neuro Mates Alert System</div>
          <div class="wa-contact-status"><span class="wa-live-dot"></span>Live</div>
        </div>
        <div class="wa-header-actions">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>
        </div>
      </div>
      <!-- WhatsApp Messages Body -->
      <div class="wa-body">
        <div class="wa-date-pill"><span>Today</span></div>
        <!-- Alert Card -->
        <div class="wa-msg wa-alert-card">
          <div class="wa-msg-title wa-alert-title">
            <span class="wa-msg-icon">🚨</span>
            <b>EMERGENCY ALERT &bull; 10:14 AM</b>
          </div>
          <p class="wa-msg-text">Abnormal hand tremor or possible fall detected for <strong>Alexander Thorne</strong>. Siren activated. Checking on status. Caretaker notified.</p>
        </div>
        <!-- Safe Card -->
        <div class="wa-msg wa-safe-card">
          <div class="wa-msg-title wa-safe-title">
            <span class="wa-msg-icon">✅</span>
            <b>NORMAL-STATE CONFIRMATION &bull; 10:19 AM</b>
          </div>
          <p class="wa-msg-text">Movement patterns have returned to normal monitored range. Patient is stable.</p>
        </div>
      </div>
      <!-- Bottom Input Bar -->
      <div class="wa-input-bar">
        <div class="wa-input-field">
          <span>Message</span>
          <div class="wa-input-icons">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21.4 12.6l-9 9a6 6 0 0 1-8.5-8.5l9-9a4 4 0 0 1 5.7 5.7l-9 9a2 2 0 0 1-2.8-2.8l8.5-8.5"/></svg>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
          </div>
        </div>
        <div class="wa-mic-btn">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/></svg>
        </div>
      </div>
    </div>
  </div>
</div>'''

whatsapp_css = '''
/* Ultra-crisp High-DPI Smartphone Alert Mockup */
.wa-phone-mockup {
  width: 100%;
  max-width: 320px;
  margin: 0 auto;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
}
.wa-phone-bezel {
  background: #112327;
  border-radius: 40px;
  padding: 10px;
  box-shadow: 0 24px 60px rgba(14, 59, 67, 0.22), 0 0 0 2px rgba(255,255,255,0.08);
  position: relative;
}
.wa-phone-island {
  width: 90px;
  height: 20px;
  background: #000;
  border-radius: 20px;
  position: absolute;
  top: 15px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 10;
}
.wa-phone-screen {
  background: #EFEAE2;
  background-image: radial-gradient(#D5CEBE 0.75px, transparent 0.75px);
  background-size: 14px 14px;
  border-radius: 32px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  height: 480px;
  position: relative;
}
.wa-status-bar {
  height: 34px;
  padding: 8px 18px 0;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 11px;
  font-weight: 600;
  color: #111;
  background: transparent;
  z-index: 5;
}
.wa-status-icons {
  display: flex;
  align-items: center;
  gap: 5px;
}
.wa-header {
  background: #005E54;
  color: #FFFFFF;
  padding: 8px 12px;
  display: flex;
  align-items: center;
  gap: 8px;
  box-shadow: 0 2px 6px rgba(0,0,0,0.12);
}
.wa-avatar {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: #0B7A7C;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.wa-contact-info {
  flex: 1;
  min-width: 0;
}
.wa-contact-name {
  font-size: 0.8rem;
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  line-height: 1.2;
}
.wa-contact-status {
  font-size: 0.68rem;
  opacity: 0.88;
  display: flex;
  align-items: center;
  gap: 4px;
}
.wa-live-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #25D366;
  display: inline-block;
}
.wa-body {
  flex: 1;
  padding: 12px 10px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  overflow: hidden;
}
.wa-date-pill {
  align-self: center;
  background: rgba(255, 255, 255, 0.88);
  padding: 3px 10px;
  border-radius: 8px;
  font-size: 0.65rem;
  font-weight: 600;
  color: #555;
  box-shadow: 0 1px 2px rgba(0,0,0,0.06);
}
.wa-msg {
  border-radius: 12px;
  padding: 10px 12px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.08);
  animation: pop 0.4s ease-out;
}
.wa-alert-card {
  background: #3B5753;
  color: #FFFFFF;
  border-left: 4px solid #FF5A5F;
}
.wa-alert-title {
  color: #FFAEAE;
  font-size: 0.72rem;
  letter-spacing: 0.02em;
  margin-bottom: 5px;
  display: flex;
  align-items: center;
  gap: 5px;
}
.wa-safe-card {
  background: #34524D;
  color: #FFFFFF;
  border-left: 4px solid #25D366;
}
.wa-safe-title {
  color: #92E8B8;
  font-size: 0.72rem;
  letter-spacing: 0.02em;
  margin-bottom: 5px;
  display: flex;
  align-items: center;
  gap: 5px;
}
.wa-msg-text {
  font-size: 0.74rem;
  line-height: 1.45;
  margin: 0;
  color: rgba(255,255,255,0.92);
}
.wa-msg-text strong {
  color: #FFFFFF;
}
.wa-input-bar {
  padding: 8px 10px;
  display: flex;
  align-items: center;
  gap: 6px;
  background: #F0F2F5;
}
.wa-input-field {
  flex: 1;
  background: #FFFFFF;
  height: 32px;
  border-radius: 20px;
  padding: 0 10px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 0.75rem;
  color: #999;
}
.wa-input-icons {
  display: flex;
  gap: 6px;
  color: #777;
}
.wa-mic-btn {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: #00A884;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
'''

# Replace blurry figure in neuromates-products.html, products.html, Products _ Neuro Mates.html
prod_files = ['neuromates-products.html', 'products.html', 'Products _ Neuro Mates.html']
for fn in prod_files:
    if not os.path.exists(fn): continue
    with open(fn, 'r', encoding='utf-8') as f:
        c = f.read()

    # Add whatsapp CSS if not present
    if '.wa-phone-mockup' not in c:
        c = c.replace('</style>', whatsapp_css + '\n</style>', 1)

    # Replace <figure class="fm r" ...><img data-k="p_phone" ...><figcaption>ALERT EXAMPLE · ILLUSTRATION</figcaption></figure>
    old_fig = re.search(r'<figure class="fm r"[^>]*>\s*<img data-k="p_phone"[^>]*>\s*<figcaption>ALERT EXAMPLE\s*·\s*ILLUSTRATION</figcaption>\s*</figure>', c)
    if old_fig:
        replacement = f'''<figure class="fm r" style="margin:0;max-width:340px;justify-self:center">
{whatsapp_mockup_html}
<figcaption style="margin-top:10px">ALERT EXAMPLE · ILLUSTRATION</figcaption>
</figure>'''
        c = c[:old_fig.start()] + replacement + c[old_fig.end():]
        print(f"Fix 2 applied: Replaced blurry alert image in {fn}")

    with open(fn, 'w', encoding='utf-8') as f:
        f.write(c)


# ====================================================================
# FIX 3: Alzheimer page: Max 4 routine examples with label
# ====================================================================
old_tl_pattern = r'<div class="tl r" id="tl">.*?</div>\s*<p class="r"[^>]*>Examples:.*?</p>'
new_tl_content = '''<div class="tl r" id="tl">
  <div style="--i:0">8 AM<em>Breakfast</em></div>
  <div style="--i:1">12 PM<em>Lunch & Medicine</em></div>
  <div style="--i:2">4 PM<em>Walking Exercise</em></div>
  <div style="--i:3">8 PM<em>Dinner & Rest</em></div>
</div>
<p class="r" style="margin-top:14px;font-size:.9rem;color:var(--mu)">4 structured daily routine checkpoints: Breakfast &bull; Lunch & Medicine &bull; Walking Exercise &bull; Dinner & Rest</p>'''

for fn in prod_files:
    if not os.path.exists(fn): continue
    with open(fn, 'r', encoding='utf-8') as f:
        c = f.read()

    c_new = re.sub(old_tl_pattern, new_tl_content, c, flags=re.DOTALL)
    if c_new != c:
        with open(fn, 'w', encoding='utf-8') as f:
            f.write(c_new)
        print(f"Fix 3 applied: Set max 4 routine examples with labels in {fn}")


# ====================================================================
# FIX 4: Epilepsy scroll fix (interactive buttons & mobile-friendly story)
# ====================================================================
# In neuromates-products.html, products.html, Products _ Neuro Mates.html
epilepsy_nav_js = '''
/* Interactive Epilepsy Step Tabs for Mobile & Desktop */
(function(){
  function setupEpilepsySteps(){
    const dots = document.querySelectorAll('#ed span');
    if (!dots.length) return;
    dots.forEach((dot, idx) => {
      dot.style.cursor = 'pointer';
      dot.setAttribute('role', 'button');
      dot.setAttribute('tabindex', '0');
      dot.onclick = () => {
        epStep = idx;
        if (typeof es !== 'undefined') es = -1; // trigger update
        dots.forEach((d, i) => d.classList.toggle('on', i <= idx));
        const eh = document.getElementById('eh');
        const ep = document.getElementById('ep');
        if (eh && ep && typeof ES !== 'undefined' && ES[idx]) {
          eh.textContent = ES[idx][0];
          ep.textContent = ES[idx][1];
        }
        const a = document.getElementById('ea');
        if (a) {
          a.classList.toggle('on', idx === 2 || idx === 4);
          a.classList.toggle('okc', idx === 4);
          const eas = document.getElementById('eas');
          const eat = document.getElementById('eat');
          if (eas && eat) {
            eas.textContent = idx === 4 ? 'NORMAL-STATE CONFIRMATION' : 'EMERGENCY ALERT';
            eat.textContent = idx === 4 ? 'The patient is in a normal state. Monitoring has resumed.' : 'Abnormal EEG activity detected. Alert sent to caretaker.';
          }
        }
      };
      dot.onkeydown = (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          dot.click();
        }
      };
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setupEpilepsySteps);
  } else {
    setupEpilepsySteps();
  }
})();
'''

# Add CSS for mobile epilepsy story so it never gets locked/stuck
epilepsy_mobile_css = '''
@media(max-width:900px){
  .pin {
    height: auto !important;
    min-height: auto !important;
    position: static !important;
  }
  .pin > div {
    position: static !important;
    height: auto !important;
    min-height: auto !important;
    padding: 40px 0 32px !important;
    display: block !important;
  }
  .pin .dots {
    display: flex !important;
    gap: 8px !important;
    overflow-x: auto !important;
    padding-bottom: 6px !important;
    -webkit-overflow-scrolling: touch;
  }
  .pin .dots span {
    cursor: pointer !important;
    flex-shrink: 0 !important;
    padding: 8px 16px !important;
    font-size: 0.8rem !important;
  }
  .pin .cp2 {
    min-height: 100px !important;
    margin-top: 14px !important;
  }
  .pin canvas {
    height: 200px !important;
  }
}
'''

for fn in prod_files:
    if not os.path.exists(fn): continue
    with open(fn, 'r', encoding='utf-8') as f:
        c = f.read()

    if 'setupEpilepsySteps' not in c:
        c = c.replace('</script>', epilepsy_nav_js + '\n</script>', 1)
    if 'height: auto !important;' not in c:
        c = c.replace('</style>', epilepsy_mobile_css + '\n</style>', 1)

    with open(fn, 'w', encoding='utf-8') as f:
        f.write(c)
    print(f"Fix 4 applied: Epilepsy interactive step pills and mobile unpinning in {fn}")


# ====================================================================
# FIX 5: Paralysis capsule size mismatch
# ====================================================================
paralysis_capsule_css = '''
/* Uniform Paralysis Capsule Sizing */
.bt2 {
  display: flex !important;
  flex-wrap: wrap !important;
  gap: 10px !important;
  margin-bottom: 20px !important;
}
.bt2 button {
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  white-space: nowrap !important;
  height: 48px !important;
  min-height: 48px !important;
  padding: 0 22px !important;
  border-radius: 99px !important;
  font: 700 0.92rem var(--fb) !important;
  letter-spacing: 0.02em !important;
  box-sizing: border-box !important;
}
@media(max-width:900px){
  .bt2 button {
    height: 44px !important;
    min-height: 44px !important;
    padding: 0 16px !important;
    font-size: 0.84rem !important;
  }
}
'''

for fn in prod_files:
    if not os.path.exists(fn): continue
    with open(fn, 'r', encoding='utf-8') as f:
        c = f.read()

    if 'Uniform Paralysis Capsule Sizing' not in c:
        c = c.replace('</style>', paralysis_capsule_css + '\n</style>', 1)
        with open(fn, 'w', encoding='utf-8') as f:
            f.write(c)
        print(f"Fix 5 applied: Uniform paralysis capsule sizing in {fn}")


# ====================================================================
# FIX 6: Menu button not working & Add Back button on contact & demo
# ====================================================================
# 1. Update shared.js to export initNav and ensure it runs after dynamic nav injection
with open('assets/js/shared.js', 'r', encoding='utf-8') as f:
    s_js = f.read()

if 'window.NeuroShared.initNav' not in s_js:
    s_js = s_js.replace(
        'window.NeuroShared = {',
        'window.NeuroShared = {\n    initNav: function() { setTimeout(initNav, 0); },'
    )
    # Also in getNavHTML, schedule initNav
    s_js = s_js.replace(
        'getNavHTML: function (activeGroup = \'\') {',
        'getNavHTML: function (activeGroup = \'\') {\n      setTimeout(initNav, 10);'
    )
    with open('assets/js/shared.js', 'w', encoding='utf-8') as f:
        f.write(s_js)
    print("Fix 6: Updated shared.js with initNav export and auto-execution")

# 2. Add Back button and explicit initNav to contact.html
back_btn_html = '''<div class="nm-back-bar" style="margin-bottom:20px;">
  <a href="./index.html" class="nm-back-link">
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13l-5-5 5-5"/></svg>
    <span>Back to Home</span>
  </a>
</div>'''

back_btn_css = '''
.nm-back-bar {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  margin-bottom: 24px;
}
.nm-back-link {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 18px;
  border-radius: 99px;
  background: rgba(11, 122, 124, 0.08);
  border: 1px solid rgba(11, 122, 124, 0.2);
  color: #0B7A7C;
  font-family: var(--font-body, Figtree, sans-serif);
  font-size: 0.88rem;
  font-weight: 700;
  text-decoration: none;
  transition: all 0.2s ease;
}
.nm-back-link:hover, .nm-back-link:focus-visible {
  background: #0B7A7C;
  color: #FFFFFF;
  transform: translateX(-3px);
}
'''

for fn in ['contact.html', 'register-demo.html']:
    if not os.path.exists(fn): continue
    with open(fn, 'r', encoding='utf-8') as f:
        c = f.read()

    # Add back button CSS
    if '.nm-back-link' not in c:
        c = c.replace('</style>', back_btn_css + '\n</style>', 1)

    # Insert back button at top of main container
    if fn == 'contact.html':
        # Put right above the title or at start of .contact-container
        if '<div class="contact-container">' in c and 'nm-back-link' not in c:
            c = c.replace('<div class="contact-container">', '<div class="contact-container">\n' + back_btn_html, 1)
    elif fn == 'register-demo.html':
        if '<div class="demo-split-grid">' in c and 'nm-back-link' not in c:
            c = c.replace('<div class="demo-split-grid">', back_btn_html + '\n<div class="demo-split-grid">', 1)

    # Ensure initNav is called immediately after getNavHTML
    c = re.sub(
        r"(document\.getElementById\('nav'\)\.innerHTML\s*=\s*window\.NeuroShared\.getNavHTML\([^)]*\);)",
        r"\1\n      if (window.NeuroShared.initNav) window.NeuroShared.initNav();",
        c
    )

    with open(fn, 'w', encoding='utf-8') as f:
        f.write(c)
    print(f"Fix 6 applied: Menu fix & Back button added to {fn}")

print("\nALL 6 FIXES APPLIED SUCCESSFULLY!")
