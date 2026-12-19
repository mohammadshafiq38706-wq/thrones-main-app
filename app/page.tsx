"use client";

import { useState } from "react";

const navigation = [
  "Home",
  "Explore",
  "Create",
  "Shorts",
  "Profile",
];

export default function Home() {
  const [active, setActive] = useState("Home");

  return (
    <main className="app">

      <header className="topbar">
        <div className="logo">
          <span className="logo-icon">T</span>
          THRONES
        </div>

        <button className="search">⌕ Search</button>
        <button className="avatar">U</button>
      </header>

      <section className="welcome">
        <p className="eyebrow">WELCOME TO YOUR WORLD</p>
        <h1>CREATE YOUR <span>WORLD.</span></h1>
        <p>Watch. Create. Play. Connect.</p>

        <div className="buttons">
          <button className="primary">Explore Now</button>
          <button className="secondary">Gaming Arena</button>
        </div>
      </section>

      <section className="content">
        <div className="heading">
          <h2>{active}</h2>
          <span>THRONES V1</span>
        </div>

        <div className="cards">
          {["Videos", "Shorts", "Gaming Arena", "Creators"].map(
            (item, index) => (
              <article className="card" key={item}>
                <div className="card-icon">
                  {["▶", "▣", "♛", "✦"][index]}
                </div>
                <h3>{item}</h3>
                <p>Coming to THRONES</p>
              </article>
            )
          )}
        </div>
      </section>

      <nav className="bottom-nav">
        {navigation.map((item, index) => (
          <button
            key={item}
            className={active === item ? "active" : ""}
            onClick={() => setActive(item)}
          >
            <span>{["⌂", "⌕", "+", "▣", "◉"][index]}</span>
            {item}
          </button>
        ))}
      </nav>

    </main>
  );
}
