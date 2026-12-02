
import { useState } from "react";
import type { FormEvent } from "react";
import { supabase } from "../lib/supabase";

export default function AuthForm() {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setMessage("");

    if (isSignUp) {
      if (password.length < 6) {
        setError("Password must be at least 6 characters.");
        return;
      }

      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
    }

    setLoading(true);

    try {
      if (isSignUp) {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: window.location.origin,
          },
        });

        if (error) throw error;

        if (data.session) {
          // Email confirmation is disabled.
          // App.tsx will detect the new session.
          setMessage("Account created successfully!");
        } else {
          // Email confirmation is enabled.
          setMessage(
            "Check your email for a confirmation link, then log in."
          );
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (error) throw error;

        // App.tsx handles the session and displays the garden.
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  function switchMode() {
    setIsSignUp(!isSignUp);
    setError("");
    setMessage("");
    setConfirmPassword("");
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div>
          <div className="brand-name">ROOTCAUSE</div>
          <h1>{isSignUp ? "Create an account" : "Welcome back"}</h1>
        </div>
      </header>

      <form className="auth-card" onSubmit={handleSubmit}>
        <p>
          {isSignUp
            ? "Start growing with RootCause."
            : "Sign in to see how your garden is doing."}
        </p>

        <label htmlFor="auth-email">Email</label>
        <input
          id="auth-email"
          type="email"
          placeholder="you@example.com"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <label htmlFor="auth-password">Password</label>
        <input
          id="auth-password"
          type="password"
          placeholder="Enter your password"
          autoComplete={
            isSignUp ? "new-password" : "current-password"
          }
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={6}
        />

        {isSignUp && (
          <>
            <label htmlFor="auth-confirm-password">
              Confirm password
            </label>
            <input
              id="auth-confirm-password"
              type="password"
              placeholder="Re-enter your password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          </>
        )}

        {error && (
          <p role="alert" style={{ color: "#B42318" }}>
            {error}
          </p>
        )}

        {message && (
          <p role="status" style={{ color: "#467C52" }}>
            {message}
          </p>
        )}

        <button type="submit" disabled={loading}>
          {loading
            ? "Please wait..."
            : isSignUp
            ? "Create Account"
            : "Log In"}
        </button>

        <button
          type="button"
          className="auth-switch"
          onClick={switchMode}
          disabled={loading}
        >
          {isSignUp
            ? "Already have an account? Log in"
            : "Don't have an account? Sign up"}
        </button>
      </form>
    </div>
  );
}
