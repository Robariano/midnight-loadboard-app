import { SteadyWakePage, PhoneRibbon, dispatchHref } from "../_shared";

// Landing page for carriers who search "cargo van dispatcher" / "sprinter
// van dispatch". Served at steadywakedispatch.com/cargo-van (middleware.js).
// Keep claims to what's true and already stated elsewhere on the site:
// cargo vans first, has run 3 vans at once for one carrier, works with new
// authorities, same terms as /services. No client names.
export const metadata = {
  alternates: { canonical: "https://www.steadywakedispatch.com/cargo-van" },
  title: "Cargo Van Dispatcher for Sprinter, Transit & ProMaster Owner-Operators | Steady Wake Dispatch",
  description:
    "Cargo van dispatch for owner-operators with a Sprinter, Ford Transit or ProMaster, including brand-new authorities. Every broker checked, every rate negotiated, nothing booked without your OK. First load free.",
};

const fits = [
  ["Sprinter, Transit, ProMaster", "High-roof and standard cargo vans. I plan around your real payload and floor length, not what the load board guesses."],
  ["Brand-new MC? That's fine", "Many brokers won't touch a new authority. I know which ones will set you up, and I send them one link that shows your authority, insurance and confirmed coverage."],
  ["Expedite and hot loads", "Cargo van freight moves fast. I watch the boards so you can grab the good ones before they're gone."],
  ["Loads that pay the van", "I run the numbers on every load: miles, deadhead, fuel and your time. If it doesn't pay, I tell you and keep looking."],
];

const steps = [
  ["You tell me about your van", "Equipment, home base, lanes you like, and how often you want to be home."],
  ["I check your coverage first", "With your OK I call your insurance agent to confirm which vans and drivers are on the policy. No surprises at pickup."],
  ["I find and negotiate loads", "Every broker checked on FMCSA before I call. Every rate countered."],
  ["You approve every load", "Nothing books without your yes. I read every rate con before it reaches you."],
];

export default function CargoVanDispatch() {
  return (
    <SteadyWakePage active="">
      <section style={{ paddingTop: 32 }}>
        <p className="swd-eyebrow">Cargo van dispatch</p>
        <h1 className="swd-h">A dispatcher who specializes in cargo vans</h1>
        <p className="swd-lede">
          Cargo vans are my first focus, not an afterthought. I&apos;ve run three vans at once for one carrier, and I work
          with brand-new authorities that most dispatchers turn away.
        </p>
      </section>

      <section style={{ paddingTop: 20 }} aria-label="Who this is for">
        <div className="swd-services">
          {fits.map(([t, d]) => (
            <div className="swd-svc" key={t}>
              <div>
                <b>{t}</b>
                <span>{d}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="h-how">
        <p className="swd-eyebrow">How it works</p>
        <h3 id="h-how">Four steps to your first load</h3>
        <div className="swd-services">
          {steps.map(([t, d], i) => (
            <div className="swd-svc" key={t}>
              <div>
                <b>{i + 1}. {t}</b>
                <span>{d}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="h-terms">
        <p className="swd-eyebrow">Plain terms</p>
        <h3 id="h-terms">What it costs</h3>
        <div className="swd-prose">
          <p>
            Your first load is free, so you can see how I work before you pay anything. After that it&apos;s $100 a week
            plus 5% of each load I book, with the 5% billed after the broker pays you. No weekly fee for weeks you tell me
            ahead of time you&apos;re not running, and no fee on detention or lumper pay. Full details on the{" "}
            <a href={dispatchHref("/services")}>services page</a>.
          </p>
          <p>
            Not sure a load is worth it? Try the free{" "}
            <a href="https://nightlaneloads.com/trip">trip planner</a> or read{" "}
            <a href="https://nightlaneloads.com/blog/is-this-cargo-van-load-worth-it">how I decide if a cargo van load is worth it</a>. Comparing dispatchers? See{" "}
            <a href="https://nightlaneloads.com/blog/what-does-a-cargo-van-dispatcher-cost">what a cargo van dispatcher costs</a>.
          </p>
        </div>
      </section>

      <section className="swd-cta" style={{ paddingTop: 28 }}>
        <a className="swd-btn" href={dispatchHref("/contact")}>
          Get my first load free
        </a>
      </section>

      <PhoneRibbon />
    </SteadyWakePage>
  );
}
