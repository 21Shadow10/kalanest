"use client";

import { FormEvent, useState } from "react";
import type { CustomerQuery } from "@/lib/types";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [status, setStatus] = useState<"idle" | "done">("idle");
  const [errorMessage, setErrorMessage] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    setErrorMessage("");
    setIsSubmitting(true);

    const query: CustomerQuery = {
      id: `q-${Date.now()}`,
      name,
      email,
      subject,
      message,
      createdAt: new Date().toISOString(),
      resolved: false,
    };

    try {
      const response = await fetch("/api/queries", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(query),
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => ({}))) as {
          message?: string;
        };
        throw new Error(payload.message || "Could not submit query.");
      }

      setName("");
      setEmail("");
      setSubject("");
      setMessage("");
      setStatus("done");
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Could not submit query right now.",
      );
      setStatus("idle");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-black tracking-tight text-slate-900">Support</h1>
      <p className="text-slate-600">
        Submit your question and it will appear in the admin query queue.
      </p>

      <form
        onSubmit={onSubmit}
        className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4"
      >
        <input
          className="w-full rounded-lg border border-slate-300 px-3 py-2"
          placeholder="Your name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
        />
        <input
          className="w-full rounded-lg border border-slate-300 px-3 py-2"
          type="email"
          placeholder="Email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
        <input
          className="w-full rounded-lg border border-slate-300 px-3 py-2"
          placeholder="Subject"
          value={subject}
          onChange={(event) => setSubject(event.target.value)}
          required
        />
        <textarea
          className="w-full rounded-lg border border-slate-300 px-3 py-2"
          placeholder="Message"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          required
        />

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-full bg-slate-900 px-4 py-2 font-semibold text-white"
        >
          {isSubmitting ? "Submitting..." : "Send query"}
        </button>

        {status === "done" ? (
          <p className="text-sm font-medium text-emerald-700">Message received.</p>
        ) : null}

        {errorMessage ? (
          <p className="text-sm font-medium text-rose-700">{errorMessage}</p>
        ) : null}
      </form>
    </main>
  );
}
