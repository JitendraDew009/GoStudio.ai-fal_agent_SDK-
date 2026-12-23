"use client";

import Wordmark from "@/components/ui/Wordmark";
import styles from "./page.module.css";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Icon from "@/components/ui/Icon";

const scenes = ["gold", "olive", "campaign"];
export default function LoginPage() {
  const router = useRouter();
  const [loginId, setLoginId] = useState(() =>
    typeof window === "undefined"
      ? ""
      : localStorage.getItem("studio-login") || "",
  );
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [profile, setProfile] = useState(false);
  const [remember, setRemember] = useState(Boolean(loginId));
  const [help, setHelp] = useState(false);
  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (profile || paused) return;
    const timer = window.setTimeout(
      () => setSlide((slide + 1) % scenes.length),
      5000,
    );
    return () => window.clearTimeout(timer);
  }, [profile, paused, slide]);
  const [name, setName] = useState("");

  useEffect(() => {
    const sync = () => setProfile(location.hash === "#profile");
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!loginId.trim() || !password) {
      setError("Enter your login ID and password.");
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ loginId, password }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          typeof data?.error === "string" ? data.error : "Unable to sign in.",
        );
      }

      if (remember) localStorage.setItem("studio-login", loginId.trim());
      else localStorage.removeItem("studio-login");
      if (profile && name.trim())
        localStorage.setItem("studio-name", name.trim());
      setPassword("");
      setShowPassword(false);
      if (!remember) setLoginId("");
      router.replace("/");
      router.refresh();
    } catch (exception) {
      setError(
        exception instanceof Error ? exception.message : "Unable to sign in.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className={styles.page}>
      <section>
        <a href="/welcome">
          <Wordmark />
        </a>
        <form onSubmit={handleSubmit}>
          <h1>{profile ? "Set up your profile" : "Welcome back"}</h1>
          <p>
            {profile
              ? "Use your login credentials to begin."
              : "Sign in to continue editing your projects."}
          </p>
          {profile && (
            <label>
              Full name
              <span>
                <Icon name="user" />
                <input
                  required
                  name="profile"
                  autoComplete="name"
                  placeholder="Enter your full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </span>
            </label>
          )}
          <label>
            Login ID
            <span>
              <Icon name="mail" />
              <input
                required
                id="login-id"
                autoComplete="username"
                placeholder="Enter your login ID"
                value={loginId}
                onChange={(e) => setLoginId(e.target.value)}
              />
            </span>
          </label>
          <label>
            Password
            <span>
              <Icon name="lock" />
              <input
                required
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword(!showPassword)}
              >
                <Icon name={showPassword ? "eyeOff" : "eye"} />
              </button>
            </span>
          </label>
          <div>
            <label>
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
              />{" "}
              Remember ID
            </label>
            <button
              type="button"
              className="underline"
              aria-expanded={help}
              onClick={() => setHelp(!help)}
            >
              Forgot password?
            </button>
          </div>
          {help && (
            <small>Contact your administrator for sign-in details.</small>
          )}
          {error && (
            <small role="alert" className="text-danger">
              {error}
            </small>
          )}
          <button type="submit" disabled={isSubmitting}>
            {isSubmitting
              ? "Signing in…"
              : profile
                ? "Save profile and sign in"
                : "Sign in"}{" "}
            <Icon name="arrow" />
          </button>
          {profile && (
            <small>
              Your name stays on this device. This requires an existing login.
            </small>
          )}
          <footer>
            {profile ? "Already set up?" : "New to Product Studio?"}{" "}
            <a href={profile ? "#login" : "#profile"}>
              {profile ? "Sign in" : "Set up profile"}
            </a>
          </footer>
        </form>
      </section>
      <aside aria-label="Campaign examples">
        {scenes.map((scene, i) => (
          <span
            aria-hidden="true"
            key={scene}
            className={styles.scene}
            data-active={(profile ? 1 : slide) === i}
            style={{ backgroundImage: "url(/photos/" + scene + ".webp)" }}
          />
        ))}
        {profile ? (
          <>
            <strong>✧　 Add soft sunlight and olive leaves</strong>
            <div>✓ Upload　 ───　 ✓ Describe　 ───　 ✓ Create</div>
          </>
        ) : (
          <>
            <h2>From product shot to campaign.</h2>
            <div>
              {
                [
                  "Azeel · Golden hour",
                  "Olive · Soft sunlight",
                  "Azeel · Twilight",
                ][slide]
              }
              <nav aria-label="Campaign controls">
                <button
                  className={styles.pause}
                  aria-label={paused ? "Play slideshow" : "Pause slideshow"}
                  onClick={() => setPaused((v) => !v)}
                >
                  {paused ? "▶" : "Ⅱ"}
                </button>
                {scenes.map((scene, i) => (
                  <button
                    key={scene}
                    aria-label={"Show campaign " + (i + 1)}
                    aria-pressed={slide === i}
                    onClick={() => setSlide(i)}
                  />
                ))}
              </nav>
            </div>
          </>
        )}
      </aside>
    </main>
  );
}
