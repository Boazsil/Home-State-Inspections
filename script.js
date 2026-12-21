document.addEventListener('DOMContentLoaded', function () {
  var yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('main-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    nav.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        nav.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // The quote form used to be handled here: it built a mailto: link and pushed the
  // browser at it, which opened a draft in the visitor's own email app and left them to
  // press send. That is gone. contact.html now posts straight to FormSubmit, so the
  // submission no longer depends on JavaScript running at all.

  // Services page: collapse the categories on phones.
  //
  // The groups and the jump list are <details> that ship open, so desktop and the
  // no-JS case get the old flat page. All this does is close them below 700px. The
  // general inspection stays open because it is the service most visitors came for
  // and burying it behind a tap would be a step backwards.
  //
  // State is only reset when the breakpoint actually changes, not on every resize,
  // so a group the visitor opened stays open while they scroll on a phone (mobile
  // browsers fire resize when the address bar hides).
  var svcGroups = document.querySelectorAll('.svc-group');
  var svcJump = document.querySelector('.svc-jump');

  if (svcGroups.length || svcJump) {
    var phone = window.matchMedia('(max-width: 700px)');

    var applyBreakpoint = function () {
      var narrow = phone.matches;
      Array.prototype.forEach.call(svcGroups, function (group, i) {
        group.open = narrow ? i === 0 : true;
      });
      if (svcJump) {
        svcJump.open = !narrow;
      }
      // Whatever we just closed may have been holding the anchor the visitor
      // arrived on, so re-open the path to it.
      revealTarget(window.location.hash);
    };

    // Opens every <details> between the target and the page, innermost first, so a
    // jump link can reach a service inside a collapsed category.
    function revealTarget(hash) {
      if (!hash || hash.length < 2) return null;
      var target;
      try {
        target = document.querySelector(hash);
      } catch (e) {
        return null; // not a usable selector
      }
      if (!target) return null;
      var box = target.closest('details');
      while (box) {
        box.open = true;
        box = box.parentElement ? box.parentElement.closest('details') : null;
      }
      return target;
    }

    document.addEventListener('click', function (e) {
      var link = e.target.closest ? e.target.closest('a[href^="#"]') : null;
      if (!link) return;
      var target = revealTarget(link.getAttribute('href'));
      if (!target) return;
      // The category was just opened, so let the browser lay it out before it
      // scrolls, otherwise it aims at where the anchor used to be.
      e.preventDefault();
      history.pushState(null, "", link.getAttribute("href"));
      target.scrollIntoView({ behavior: "smooth" });
      // On a phone the jump list is covering the page, so get it out of the way.
      if (svcJump && phone.matches) svcJump.open = false;
    });

    window.addEventListener('hashchange', function () {
      var target = revealTarget(window.location.hash);
      if (target) target.scrollIntoView();
    });

    if (phone.addEventListener) {
      phone.addEventListener('change', applyBreakpoint);
    } else if (phone.addListener) {
      phone.addListener(applyBreakpoint); // Safari < 14
    }
    applyBreakpoint();

    // Landing on services.html#mold from another page: the browser attempted that
    // scroll while the category was still collapsed and the anchor was at height 0,
    // so it ended up at the top of the page. applyBreakpoint has since opened the
    // category, so the jump has to be made again.
    var landed = revealTarget(window.location.hash);
    if (landed) landed.scrollIntoView();
  }

  // Conversion tracking.
  //
  // This site does NOT have an editable Tag Manager container. The GTM-TVVBFK6N id
  // in the page header belongs to the Google tag that Analytics generated for the
  // G-1J1RS6ZVJ2 property: it is configured from Analytics, not from
  // tagmanager.google.com, and it holds no custom tags or triggers. So pushing a
  // named event into the dataLayer would land nowhere, because nothing is listening
  // for it.
  //
  // gtag('event', ...) does reach Analytics. Verified against the live site: the
  // call produces a request to google-analytics.com carrying en=phone_click and
  // tid=G-1J1RS6ZVJ2.
  //
  // The dataLayer branch below is only a fallback for a future setup that has a real
  // Tag Manager container and no Google tag. The two are mutually exclusive, so an
  // event can never be counted twice.
  //
  // Analytics sends these with sendBeacon, which survives the page unloading, so a
  // click that navigates away still gets counted. It also batches them, so a hit can
  // take a few seconds to leave the browser.
  function track(name, params) {
    params = params || {};
    params.page_path = window.location.pathname;

    if (typeof window.gtag === 'function') {
      window.gtag('event', name, params);
      return;
    }

    window.dataLayer = window.dataLayer || [];
    params.event = name;
    window.dataLayer.push(params);
  }

  document.addEventListener('click', function (e) {
    var link = e.target.closest ? e.target.closest('a[href]') : null;
    if (!link) return;
    var href = link.getAttribute('href') || '';
    var label = (link.textContent || '').replace(/\s+/g, ' ').trim();

    if (href.indexOf('tel:') === 0) {
      track('phone_click', { link_url: href, link_text: label });
      return;
    }

    // The outside scheduler. Booking a slot there is the conversion, so it counts
    // the same as sending the quote form. The "Get a Free Quote" buttons are not
    // counted here: they only move the visitor to contact.html, and counting a page
    // change as a submission would inflate the number badly. The real submission on
    // that page is caught below.
    if (href.indexOf('goisn.net') > -1) {
      track('form_submit', { link_url: href, link_text: label });
    }
  });

  var quoteForm = document.getElementById('quote-form');
  if (quoteForm) {
    quoteForm.addEventListener('submit', function () {
      track('form_submit', { form_id: 'quote-form' });
    });
  }
});
