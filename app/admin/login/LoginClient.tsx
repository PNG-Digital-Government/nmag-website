"use client";

import { Authenticator } from "@aws-amplify/ui-react";
import "@aws-amplify/ui-react/styles.css";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { whoAmI } from "@/lib/admin/client";
import { topRole } from "@/lib/admin/roles";
import css from "../admin.module.css";

const components = {
  Header() {
    return (
      <div className={css.loginHead}>
        <Image src="/images/nmag-seal.webp" alt="" width={72} height={72} priority />
        <div>
          <div className="eyebrow">Staff only</div>
          <h1>NMAG Admin sign-in</h1>
        </div>
      </div>
    );
  },
  Footer() {
    return (
      <p className={css.loginFoot}>
        Accounts are by invitation. Ask an Administrator if you need one. <Link href="/">Back to the website</Link>
      </p>
    );
  },
};

/** After sign-in: send staff to the dashboard, or explain that they have no role yet. */
function AfterSignIn({ signOut }: { signOut?: () => void }) {
  const router = useRouter();
  const [noRole, setNoRole] = useState(false);

  useEffect(() => {
    whoAmI()
      .then(({ groups }) => (topRole(groups) ? router.replace("/admin") : setNoRole(true)))
      .catch(() => setNoRole(true));
  }, [router]);

  if (!noRole) return <p className={css.help}>Signing you in…</p>;
  return (
    <section className={css.panel}>
      <h2>No role yet</h2>
      <p>Your account exists but hasn&apos;t been given a role. Ask an Administrator to set one in Admin → Users, then sign in again.</p>
      <button className="btn btn-primary btn-sm" type="button" onClick={signOut}>
        Sign out
      </button>
    </section>
  );
}

/**
 * Amplify's sign-in screen: email + password, then a code from an
 * authenticator app (the first sign-in shows a QR code to set one up).
 * Sign-up is hidden: accounts are invite-only.
 */
export function LoginClient() {
  return (
    <main className={css.login} id="main-content">
      <Authenticator hideSignUp components={components}>
        {({ signOut }) => <AfterSignIn signOut={signOut} />}
      </Authenticator>
    </main>
  );
}
