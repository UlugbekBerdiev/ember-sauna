// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TAG_MANAGER_HOST, tagManagerId, tagManagerScript } from "./tag-manager";

type TestWindow = Window & { emberTagManagerStarted?: boolean };

/** Runs the <head> script as the browser would. Tests run on localhost, so that is the "live" host here. */
function runHeadScript(host = window.location.hostname) {
  new Function(tagManagerScript("GTM-TEST123", host))();
}

function loadedScripts() {
  return [...document.querySelectorAll("script")].map((script) => script.src);
}

describe("Google Tag Manager", () => {
  beforeEach(() => {
    document.head.innerHTML = "";
    delete window.dataLayer;
    delete window.gtag;
    delete window.emberStartTagManager;
    delete (window as TestWindow).emberTagManagerStarted;
    window.history.replaceState(null, "", "/");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    Reflect.deleteProperty(navigator, "globalPrivacyControl");
  });

  it("uses the business's container, on the live site's address", () => {
    expect(tagManagerId()).toBe("GTM-MWXJT7ZQ");
    expect(TAG_MANAGER_HOST).toBe("www.mobilesaunarent.com");
  });

  it("can be pointed at another container or turned off", () => {
    vi.stubEnv("NEXT_PUBLIC_GTM_ID", " gtm-abc123 ");
    expect(tagManagerId()).toBe("GTM-ABC123");
    vi.stubEnv("NEXT_PUBLIC_GTM_ID", "");
    expect(tagManagerId()).toBe("");
    vi.stubEnv("NEXT_PUBLIC_GTM_ID", 'GTM-1"></script>');
    expect(tagManagerId()).toBe("");
  });

  it("starts with Google's install code: gtag('js') and gtm.js", () => {
    runHeadScript();
    expect(loadedScripts()).toEqual(["https://www.googletagmanager.com/gtm.js?id=GTM-TEST123"]);
    const [command] = window.dataLayer as IArguments[];
    expect(Array.from(command)[0]).toBe("js");
    expect(Array.from(command)[1]).toBeInstanceOf(Date);
  });

  it("stays off on preview sites, private pages and payment addresses", () => {
    runHeadScript("www.mobilesaunarent.com");
    for (const address of ["/admin/bookings", "/agreement/invite/abc123", "/book/confirmation?payment_intent_client_secret=pi_1_secret"]) {
      window.history.replaceState(null, "", address);
      runHeadScript();
    }
    expect(loadedScripts()).toEqual([]);
    expect(window.dataLayer).toBeUndefined();
  });

  it("stays off when the browser sends Global Privacy Control", () => {
    Object.defineProperty(navigator, "globalPrivacyControl", { value: true, configurable: true });
    runHeadScript();
    expect(loadedScripts()).toEqual([]);
  });

  it("starts once the confirmation page has removed the payment secret, and only once", () => {
    window.history.replaceState(null, "", "/book/confirmation?payment_intent=pi_1&payment_intent_client_secret=pi_1_secret");
    runHeadScript();
    expect(loadedScripts()).toEqual([]);

    window.history.replaceState(null, "", "/book/confirmation?reference=EMB-1");
    expect(window.emberStartTagManager?.()).toBe(true);
    expect(window.emberStartTagManager?.()).toBe(true);
    expect(loadedScripts()).toHaveLength(1);
  });
});
