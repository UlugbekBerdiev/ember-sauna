import { SITE_URL } from "./site-map";
import { PRIVATE_PATH, SECRET_QUERY } from "./tracking";

/**
 * Google Tag Manager container for the live site. Google Ads conversions and other Google
 * tags are set up inside it. Set NEXT_PUBLIC_GTM_ID to use another container, or to an
 * empty value to turn Tag Manager off (see .env.example).
 */
const DEFAULT_CONTAINER_ID = "GTM-MWXJT7ZQ";

/** Tag Manager runs only on the live site, never on preview deployments or local copies. */
export const TAG_MANAGER_HOST = new URL(SITE_URL).hostname;

export function tagManagerId() {
  const id = (process.env.NEXT_PUBLIC_GTM_ID ?? DEFAULT_CONTAINER_ID).trim().toUpperCase();
  return /^GTM-[A-Z0-9]+$/.test(id) ? id : "";
}

/**
 * Google's install code for Tag Manager (gtm.js, started with gtag('js')), for the page <head>.
 * It runs only where the other ad tools may run: on the live site, not on private pages or
 * addresses carrying payment secrets, and not when the browser sends Global Privacy Control.
 * window.emberStartTagManager lets src/lib/tracking.ts start it later, for example once the
 * booking confirmation page has taken the payment secret out of its address.
 */
export function tagManagerScript(id: string, host: string) {
  const src = `https://www.googletagmanager.com/gtm.js?id=${id}`;
  return `(function (w, d) {
  w.emberStartTagManager = function () {
    if (w.emberTagManagerStarted) return true;
    if (location.hostname !== ${JSON.stringify(host)} || navigator.globalPrivacyControl) return false;
    if (${PRIVATE_PATH}.test(location.pathname) || ${SECRET_QUERY}.test(location.search)) return false;
    w.emberTagManagerStarted = true;
    w.dataLayer = w.dataLayer || [];
    w.gtag = function () { w.dataLayer.push(arguments); };
    w.gtag("js", new Date());
    var script = d.createElement("script");
    script.async = true;
    script.src = ${JSON.stringify(src)};
    d.head.appendChild(script);
    return true;
  };
  w.emberStartTagManager();
})(window, document);`;
}
