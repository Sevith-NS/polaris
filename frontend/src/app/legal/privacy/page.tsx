import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Privacy' };

export default function Privacy() {
  return (
    <>
      <h1>Privacy</h1>
      <p className="text-caption text-fg-3">Last updated 27 December 2026</p>
      <p className="text-fg">
        In short, Polaris keeps only what it needs to run your account. We don&apos;t sell your data, show ads or
        track you. Your broker login stays in your own browser. You can download or delete everything at any time.
      </p>

      <h2>What Polaris keeps</h2>
      <ul className="flex flex-col gap-2">
        <li><strong>Your sign-in.</strong> Your email, name and security settings are held by Clerk, our sign-in provider. Polaris never sees your password. If you request access, Clerk keeps the email you give so we can invite you. If you join the waitlist while you&apos;re signed in, Clerk keeps the date.</li>
        <li><strong>Your setup.</strong> Your base currency, the markets you follow and your risk per trade.</li>
        <li><strong>Your paper trading.</strong> Your paper account, every paper order that filled, and the notes the AI desk keeps for you.</li>
        <li><strong>Your watchlists and alerts.</strong> The symbols you follow, the alerts you set and when each one fired.</li>
        <li><strong>Your Ask Polaris chats.</strong> Your questions and the answers, so you can come back to them.</li>
        <li><strong>Your AI use.</strong> How many questions, desk runs and Deep Dives you use each day, to keep to the daily limits.</li>
        <li><strong>Service logs.</strong> Request times, errors and reference codes, used to run and fix Polaris. Tokens and keys are removed before anything is logged.</li>
      </ul>
      <p>Your data is stored in a database run by Neon, in the United States. Every row is tied to your account, and the database itself refuses to show it to anyone else.</p>

      <h2>What stays in your browser</h2>
      <ul className="flex flex-col gap-2">
        <li><strong>Your broker connection.</strong> When you connect a broker, its access token and any app keys you enter are encrypted into a cookie in your browser. Only the Polaris server can open it, and only to read your holdings, positions, and the name and client ID on the account. It&apos;s deleted when you disconnect, or when the time you chose runs out, 90 days at most. Your holdings are read live from your broker and never stored.</li>
        <li><strong>Display choices.</strong> Things like a collapsed sidebar, your last tab and the symbols you opened recently are saved in this browser only.</li>
        <li><strong>Your lessons.</strong> Which lessons in Learn you finished is saved in this browser only, with or without an account.</li>
        <li><strong>Your last run in Your fund.</strong> The choices you made are saved in this browser only, so you can go on later.</li>
      </ul>

      <h2>Who else sees what</h2>
      <ul className="flex flex-col gap-2">
        <li><strong>AI providers.</strong> When you ask Polaris a question, your question, the rest of that chat and a summary of your paper portfolio (cash, up to 12 positions and the markets you follow) go to the AI model that writes the answer. That is Google Gemini, or a model reached through OpenRouter. Depending on the service used, the provider may keep what it&apos;s sent and use it to improve its models. Don&apos;t put anything in a question that you wouldn&apos;t want kept.</li>
        <li><strong>Shared research.</strong> The AI desk and Deep Dive send only market data about a symbol, nothing about you. Their write-ups are saved and can be shown to anyone else who opens that symbol. The newest one about a symbol stays until a newer one replaces it.</li>
        <li><strong>Your broker.</strong> Polaris asks your broker for your holdings, positions, and the name and client ID on the account, using the connection you set up. It never places an order.</li>
        <li><strong>YouTube.</strong> Lessons in Learn have videos from YouTube, and Polaris uses YouTube API Services to show how often they were watched. Nothing is loaded from YouTube until you play a video. From then on Google gets your IP address and what you watch, and it can set cookies or use similar storage in your browser, under the <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer" className="text-fg underline underline-offset-4">Google Privacy Policy</a>. We don&apos;t send Google anything about your account.</li>
        <li><strong>Market data and news sources.</strong> Symbols you look up are requested from public sources such as Yahoo Finance and NSE. Nothing that identifies you is attached.</li>
        <li><strong>The services that run Polaris.</strong> Clerk for sign-in, Neon for the database and Vercel for hosting handle your data on our behalf, in the United States.</li>
      </ul>
      <p>The only cookies Polaris uses are Clerk&apos;s, which keep you signed in, and your broker cookie if you connect one. No analytics, no ad trackers.</p>

      <h2>Your controls</h2>
      <ul className="flex flex-col gap-2">
        <li><strong>Download your data.</strong> Go to Settings, then Data and privacy, then Export my data. You get one file with everything Polaris stores about you.</li>
        <li><strong>Delete your account.</strong> Delete my account, in the same place, removes your sign-in and all your Polaris data together.</li>
        <li><strong>Delete parts of it.</strong> Delete a chat from your chats list. Journal entries you delete can be restored for 30 days.</li>
        <li><strong>Disconnect a broker.</strong> Go to Settings, then Brokers. The cookie is removed straight away.</li>
        <li><strong>Protect your account.</strong> Turn on two-step verification and check the devices signed in, under Settings.</li>
      </ul>

      <h2>How long we keep it</h2>
      <p>Until you delete it, or delete your account. Logs are kept for a short time by our hosting provider.</p>

      <h2>Questions</h2>
      <p>Reply to your invitation email and it reaches the person who runs Polaris.</p>
    </>
  );
}
