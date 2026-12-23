"use client";

import { useState } from "react";
import Wordmark from "@/components/ui/Wordmark";
import Icon from "@/components/ui/Icon";
import styles from "./page.module.css";

const examples = ["Skincare", "Coffee", "Headphones"];

export default function Welcome() {
  const [split, setSplit] = useState(43);
  const [example, setExample] = useState("");
  return (
    <main className={styles.page}>
      <header>
        <Wordmark />
        <nav>
          <a href="#how-it-works">How it works</a>
          <a href="#examples">Examples</a>
        </nav>
        <a href="/login">Sign in</a>
        <a className="bg-primary" href="/login#profile">
          Get started
        </a>
      </header>
      <section>
        <div>
          <strong>
            <Icon name="sparkles" className="text-primary" size={34} /> AI
            product photography
          </strong>
          <h1>
            Turn product
            <br />
            photos <span className="text-primary">into ads.</span>
          </h1>
          <p>
            Upload a photo, describe the look, and compare your results side by
            side.
          </p>
          <div className={styles.actions}>
            <a className="bg-primary" href="/login">
              Start creating <Icon name="arrow" />
            </a>
            <a href="#examples">View examples</a>
          </div>
        </div>
        <div id="example" className={styles.demo}>
          <div style={{ clipPath: "inset(0 " + (100 - split) + "% 0 0)" }}>
            <b style={{ opacity: split < 22 ? 0 : 1 }}>
              <Icon name="image" /> Original
            </b>
          </div>
          <div style={{ clipPath: "inset(0 0 0 " + split + "%)" }}>
            <b style={{ opacity: split > 76 ? 0 : 1 }}>
              <Icon name="sparkles" /> Generated
            </b>
          </div>
          <i
            aria-hidden="true"
            className={styles.divider}
            style={{ left: split + "%" }}
          />
          <span
            aria-hidden="true"
            style={{ left: "clamp(1.1em, " + split + "%, 100% - 1.1em)" }}
          >
            <Icon name="back" size={18} />
            <Icon name="back" size={18} className="rotate-180" />
          </span>
          <input
            type="range"
            min="0"
            max="100"
            aria-label="Compare original and generated photos"
            aria-valuetext={
              split + "% original, " + (100 - split) + "% generated"
            }
            value={split}
            onChange={(e) => setSplit(+e.target.value)}
          />
          <a href="/login">
            <Icon name="sparkles" className="text-primary" /> Give it warm,
            cinematic lighting <Icon name="arrow" className="bg-primary" />
          </a>
        </div>
      </section>
      <div id="examples" className={styles.examples}>
        {examples.map((item) => (
          <button
            key={item}
            onClick={(e) => {
              setExample(item);
              e.currentTarget.parentElement
                ?.querySelector("dialog")
                ?.showModal();
            }}
            style={{
              backgroundImage: "url(/photos/" + item.toLowerCase() + ".webp)",
            }}
          >
            {item} ↗
          </button>
        ))}
        <dialog
          onClick={(e) => {
            if (e.target !== e.currentTarget) return;
            const rect = e.currentTarget.getBoundingClientRect();
            if (
              e.clientX < rect.left ||
              e.clientX > rect.right ||
              e.clientY < rect.top ||
              e.clientY > rect.bottom
            )
              e.currentTarget.close();
          }}
          className="m-auto rounded-2xl border border-border bg-surface p-5 text-foreground backdrop:bg-black/75"
        >
          <form method="dialog" className="mb-4 flex justify-between">
            {example}
            <button aria-label="Close example">×</button>
          </form>
          {example && (
            <div
              className="aspect-[3/2] w-[min(76vw,540px,98dvh)] rounded-xl bg-cover bg-center"
              style={{
                backgroundImage:
                  "url(/photos/" + example.toLowerCase() + ".webp)",
              }}
            />
          )}
        </dialog>
      </div>
      <footer id="how-it-works">
        <h2>How it works</h2>
        <ol>
          <li>Upload your product photo.</li>
          <li>Describe the lighting, setting and style.</li>
          <li>Compare versions and download your favorite.</li>
        </ol>
      </footer>
    </main>
  );
}
