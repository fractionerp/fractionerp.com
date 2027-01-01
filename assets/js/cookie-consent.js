(function () {
  'use strict';

  var COOKIE_NAME = 'cookie_consent';
  var COOKIE_DAYS = 365;

  function setCookie(name, value, days) {
    var expires = '';
    if (days) {
      var date = new Date();
      date.setTime(date.getTime() + days * 24 * 60 * 60 * 1000);
      expires = '; expires=' + date.toUTCString();
    }
    document.cookie = name + '=' + value + expires + '; path=/; SameSite=Lax';
  }

  function getCookie(name) {
    var match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
    return match ? match[2] : null;
  }

  // Keep the first consented visit separate from the latest campaign tags.
  function rememberEntry(url, analytics) {
    var key = 'fraction_entry';
    window.fractionEntry = '';
    if (!analytics) {
      try { window.sessionStorage.removeItem(key); } catch (error) { /* Storage disabled. */ }
      return;
    }
    var referrer = '';
    try {
      var source = new URL(document.referrer);
      if (/^https?:$/.test(source.protocol) && source.origin !== url.origin) {
        referrer = source.hostname.slice(0, 80);
      }
    } catch (error) { /* No usable referrer. */ }
    var entry = 'Landing: ' + url.pathname.slice(0, 140);
    if (referrer) entry += ' | Referrer: ' + referrer;
    try {
      var saved = window.sessionStorage.getItem(key);
      if (saved) entry = saved;
      else window.sessionStorage.setItem(key, entry);
    } catch (error) { /* Only the current page is available. */ }
    window.fractionEntry = entry;
  }

  // Keep the latest tagged visit in this tab, without carrying arbitrary URL data into the CRM.
  function campaignUrl() {
    var url = new URL(window.location.href);
    var analytics = getCookie(COOKIE_NAME) === 'accepted';
    rememberEntry(url, analytics);
    var ads = analytics && getCookie('ad_measurement') === 'accepted';
    var keys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_id', 'utm_term', 'utm_content'];
    var clicks = ['gclid', 'gbraid', 'wbraid', 'msclkid', 'fbclid'];
    var tags = new URLSearchParams();
    var tagged = false;
    keys.concat(clicks).forEach(function (key) {
      var value = url.searchParams.get(key);
      if (!value) return;
      tagged = true;
      if (analytics && (ads || keys.includes(key))) tags.set(key, value.slice(0, 256));
    });
    try {
      if (!analytics) window.sessionStorage.removeItem('fraction_campaign');
      else {
        if (!tagged) tags = new URLSearchParams(window.sessionStorage.getItem('fraction_campaign') || '');
        if (!ads) clicks.forEach(function (key) { tags.delete(key); });
        window.sessionStorage.setItem('fraction_campaign', tags.toString());
      }
    } catch (error) { /* Storage may be disabled. Current-page tags still work. */ }
    url.search = tags.toString();
    url.hash = '';
    return url.href;
  }

  window.fractionCampaignUrl = campaignUrl;

  function grantAnalyticsConsent() {
    campaignUrl();
    var adConsent = getCookie('ad_measurement') === 'accepted' ? 'granted' : 'denied';
    if (typeof window.gtag !== 'function') return;
    window.gtag('consent', 'update', {
      'analytics_storage': 'granted',
      'ad_storage': adConsent,
      'ad_user_data': adConsent
    });
  }

  function showBanner() {
    var banner = document.getElementById('cookie-consent');
    if (banner) {
      banner.style.display = 'block';
      // Trigger reflow then add active class for animation
      banner.offsetHeight;
      banner.classList.add('active');
    }
  }

  function hideBanner() {
    var banner = document.getElementById('cookie-consent');
    if (banner) {
      banner.classList.remove('active');
      setTimeout(function () {
        banner.style.display = 'none';
      }, 400);
    }
  }

  function init() {
    var consent = getCookie(COOKIE_NAME);

    // If already consented, upgrade GA consent state
    if (consent === 'accepted') {
      grantAnalyticsConsent();
      return;
    }

    campaignUrl();
    // If already rejected, GA stays in cookieless/denied mode (Consent Mode default)
    if (consent === 'rejected') {
      return;
    }

    // No choice yet — show the banner
    showBanner();

    var acceptBtn = document.getElementById('cookie-accept');
    var rejectBtn = document.getElementById('cookie-reject');

    function accept(ads) {
      setCookie(COOKIE_NAME, 'accepted', COOKIE_DAYS);
      setCookie('ad_measurement', ads ? 'accepted' : 'rejected', COOKIE_DAYS);
      grantAnalyticsConsent();
      hideBanner();
    }

    var analyticsBtn = document.getElementById('cookie-analytics');
    if (acceptBtn) acceptBtn.addEventListener('click', function () { accept(true); });
    if (analyticsBtn) analyticsBtn.addEventListener('click', function () { accept(false); });

    if (rejectBtn) {
      rejectBtn.addEventListener('click', function () {
        setCookie(COOKIE_NAME, 'rejected', COOKIE_DAYS);
        setCookie('ad_measurement', 'rejected', COOKIE_DAYS);
        campaignUrl();
        hideBanner();
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
