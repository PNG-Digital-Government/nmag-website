import Link from "next/link";

/** For addresses outside the site's pages. Pages inside the site use app/(site)/not-found.tsx. */
export default function RootNotFound() {
  return (
    <main id="main-content" className="gate" style={{ minHeight: "100vh" }}>
      <div className="eb">National Museum &amp; Art Gallery</div>
      <h1>Page not found</h1>
      <p>The page you&apos;re looking for isn&apos;t here.</p>
      <div className="rule" aria-hidden="true" />
      <Link className="btn btn-accent" href="/">
        Go to the homepage
      </Link>
    </main>
  );
}
