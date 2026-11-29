import Link from "next/link";
import css from "./admin.module.css";

/** Shown in mock mode, or before any backend has been deployed. */
export function NotConnected() {
  return (
    <main className={css.narrow} id="main-content">
      <section className={css.panel}>
        <div className="eyebrow">NMAG Admin</div>
        <h1>Backend not connected yet</h1>
        <p>
          Staff sign-in and editing need the Amplify backend. Run <code>npx ampx sandbox</code> (or deploy on AWS Amplify Hosting), make sure{" "}
          <code>NEXT_PUBLIC_USE_MOCK_DATA</code> isn&apos;t set to <code>true</code>, then restart <code>npm run dev</code>. See README.md.
        </p>
        <p>Until then the website shows its sample content.</p>
        <Link className="btn btn-outline btn-sm" href="/">
          View the website
        </Link>
      </section>
    </main>
  );
}
