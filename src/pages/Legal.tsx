import { SiteFooter, SiteHeader } from "@/components/SiteChrome";

const UPDATED = "20 December 2026";

export function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background"><SiteHeader />
      <main className="mx-auto max-w-3xl px-4 py-10 text-sm leading-7 text-slate-300">
        <h1 className="text-3xl font-extrabold text-white">Privacy Policy</h1>
        <p className="mt-2 text-slate-500">Last updated: {UPDATED}</p>
        <h2 className="mt-8 text-lg font-bold text-white">What we collect</h2>
        <p>When you sign in we store your email address and, if you add them, your name and phone number. Tournament organizers may add player names and phone numbers to rosters. We store match scores, ball-by-ball records, auction results, follows and push-notification subscriptions you create.</p>
        <h2 className="mt-8 text-lg font-bold text-white">How we use it</h2>
        <p>Your email is used to send sign-in codes. Your phone number is used to link your account to player rosters and to let organizers add you as a co-organizer; phone numbers are never shown publicly. Push subscriptions are used only to send match notifications you follow.</p>
        <h2 className="mt-8 text-lg font-bold text-white">Sharing</h2>
        <p>We do not sell personal data. Public pages show tournament, team, player names and scores. Data is processed by our hosting providers (Vercel, Convex) and email provider (Gmail SMTP) only to run the service.</p>
        <h2 className="mt-8 text-lg font-bold text-white">Your choices</h2>
        <p>You can edit or clear your name and phone in your profile, unfollow matches, and turn off push notifications at any time. You can permanently delete your account and personal data from the dashboard (Delete account). Tournament score history remains as part of the tournament record without your personal details.</p>
        <h2 className="mt-8 text-lg font-bold text-white">Children</h2>
        <p>CricPulse is for community cricket leagues. If you are under 13, use it only with a parent or guardian's permission.</p>
        <h2 className="mt-8 text-lg font-bold text-white">Contact</h2>
        <p>Questions about privacy: contact the tournament organizer or the app developer through the dashboard.</p>
      </main>
    <SiteFooter /></div>
  );
}

export function TermsPage() {
  return (
    <div className="min-h-screen bg-background"><SiteHeader />
      <main className="mx-auto max-w-3xl px-4 py-10 text-sm leading-7 text-slate-300">
        <h1 className="text-3xl font-extrabold text-white">Terms of Use</h1>
        <p className="mt-2 text-slate-500">Last updated: {UPDATED}</p>
        <h2 className="mt-8 text-lg font-bold text-white">The service</h2>
        <p>CricPulse lets organizers run community cricket tournaments: fixtures, live ball-by-ball scoring, points tables, stats and friendly auction rooms. Auction rooms use play money only — no real-money gambling or payments.</p>
        <h2 className="mt-8 text-lg font-bold text-white">Your responsibilities</h2>
        <p>Only add people to rosters with their knowledge. Keep your sign-in code private. Do not enter false scores, impersonate others, or misuse another organizer's tournament. Organizers are responsible for the accuracy of scores they publish.</p>
        <h2 className="mt-8 text-lg font-bold text-white">Content</h2>
        <p>You keep ownership of the tournament data you create. By publishing it on CricPulse you allow us to display it on the public match centre.</p>
        <h2 className="mt-8 text-lg font-bold text-white">Availability</h2>
        <p>The service is provided as-is for community leagues. We may update features and these terms; continued use means you accept the updated terms.</p>
        <h2 className="mt-8 text-lg font-bold text-white">Account deletion</h2>
        <p>You may delete your account at any time from the dashboard. See the Privacy Policy for what is removed.</p>
      </main>
    <SiteFooter /></div>
  );
}
