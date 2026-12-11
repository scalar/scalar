/* Cookie preferences
 *
 * CookieYes loads on every page, but it only shows its banner (and only wires up
 * clicks on `.cky-banner-element`) in the regions targeted in the CookieYes
 * dashboard, currently the EU and UK. Everywhere else the cookie preference
 * buttons would do nothing, so styles.css hides them, along with the privacy
 * policy sentence that points to them, until this marks the page as having an
 * active banner.
 */
function markCookieBannerActive(consent) {
  if (consent && consent.activeLaw) {
    document.documentElement.classList.add('cookie-banner-active')
  }
}

// CookieYes fires this once it has decided whether a banner applies to this visitor.
document.addEventListener('cookieyes_banner_load', (event) => markCookieBannerActive(event.detail))

// In case the banner finished loading before this script ran.
if (typeof window.getCkyConsent === 'function') {
  markCookieBannerActive(window.getCkyConsent())
}
