"use client";

import { useMemo, useState } from "react";
import "./GifEmojiPicker.css";

type GifEmojiPickerProps = {
  onSelect: (item: { type: "emoji" | "gif"; value: string }) => void;
  onClose?: () => void;
};

const emojiCategories = [
  {
    name: "Smileys",
    icon: "😀",
    emojis: [
      "😀","😃","😄","😁","😆","😅","😂","🤣",
      "😊","😇","🙂","🙃","😉","😍","🥰","😘",
      "😋","😎","🤩","🥳","😭","😢","😡","🤔",
      "🤗","😴","🥺","😱","🤯","😈","💀","🤡",
    ],
  },
  {
    name: "Hearts",
    icon: "❤️",
    emojis: [
      "❤️","🧡","💛","💚","💙","💜","🖤","🤍",
      "🤎","💖","💗","💓","💞","💕","💘","💝",
      "💟","❣️","💔","❤️‍🔥",
    ],
  },
  {
    name: "Hands",
    icon: "👋",
    emojis: [
      "👋","🤚","✋","🖐️","👌","🤌","🤏","✌️",
      "🤞","🤟","🤘","🤙","👈","👉","👆","👇",
      "👍","👎","👏","🙌","🙏","💪","🫶","🤝",
    ],
  },
  {
    name: "Nature",
    icon: "🌿",
    emojis: [
      "🌸","🌹","🌻","🌼","🌷","🌺","🍀","🌿",
      "🌳","🌴","🌵","🌈","☀️","🌙","⭐","🔥",
      "❄️","🌊","🦋","🐱","🐶","🦁","🐼","🐸",
    ],
  },
  {
    name: "Food",
    icon: "🍕",
    emojis: [
      "🍕","🍔","🍟","🌭","🍿","🍩","🍪","🎂",
      "🍰","🍫","🍭","🍓","🍉","🍎","🍌","🥑",
      "☕","🧋","🍹","🍦",
    ],
  },
  {
    name: "Activities",
    icon: "⚽",
    emojis: [
      "⚽","🏀","🏈","⚾","🎾","🏆","🥇","🎮",
      "🎯","🎸","🎧","🎤","🎬","🎨","🎁","🎉",
      "🎊","🚀","✈️","🏝️",
    ],
  },
];

export default function GifEmojiPicker({
  onSelect,
  onClose,
}: GifEmojiPickerProps) {
  const [activeTab, setActiveTab] = useState<"emoji" | "gif">("emoji");
  const [activeCategory, setActiveCategory] = useState("Smileys");
  const [search, setSearch] = useState("");

  const selectedCategory = emojiCategories.find(
    (category) => category.name === activeCategory
  );

  const filteredEmojis = useMemo(() => {
    if (!search.trim()) {
      return selectedCategory?.emojis || [];
    }

    return emojiCategories
      .flatMap((category) => category.emojis)
      .filter((emoji) => emoji.includes(search.trim()));
  }, [search, selectedCategory]);

  const handleEmoji = (emoji: string) => {
    onSelect({ type: "emoji", value: emoji });
  };

  return (
    <div className="thrones-picker">
      <div className="thrones-picker-header">
        <div>
          <h3>GIFs & Emojis</h3>
          <p>Express yourself on THRONES</p>
        </div>

        {onClose && (
          <button
            type="button"
            className="picker-close"
            onClick={onClose}
            aria-label="Close picker"
          >
            ×
          </button>
        )}
      </div>

      <div className="picker-tabs">
        <button
          type="button"
          className={activeTab === "emoji" ? "active" : ""}
          onClick={() => setActiveTab("emoji")}
        >
          😊 Emojis
        </button>

        <button
          type="button"
          className={activeTab === "gif" ? "active" : ""}
          onClick={() => setActiveTab("gif")}
        >
          GIF
        </button>
      </div>

      <div className="picker-search">
        <span>⌕</span>
        <input
          type="text"
          placeholder={
            activeTab === "emoji"
              ? "Search emojis..."
              : "Search GIFs..."
          }
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {activeTab === "emoji" ? (
        <>
          <div className="emoji-categories">
            {emojiCategories.map((category) => (
              <button
                type="button"
                key={category.name}
                className={
                  activeCategory === category.name ? "selected" : ""
                }
                onClick={() => {
                  setActiveCategory(category.name);
                  setSearch("");
                }}
                title={category.name}
              >
                {category.icon}
              </button>
            ))}
          </div>

          <div className="emoji-grid">
            {filteredEmojis.map((emoji, index) => (
              <button
                type="button"
                key={`${emoji}-${index}`}
                onClick={() => handleEmoji(emoji)}
                title="Select emoji"
              >
                {emoji}
              </button>
            ))}
          </div>

          {filteredEmojis.length === 0 && (
            <div className="picker-empty">
              No matching emojis found.
            </div>
          )}
        </>
      ) : (
        <div className="gif-coming-soon">
          <div className="gif-icon">GIF</div>
          <h3>GIF Library</h3>
          <p>
            Trending GIFs, funny reactions and animated stickers
            will appear here.
          </p>
          <span>GIF provider integration coming next</span>
        </div>
      )}

      <div className="picker-footer">
        <span>THRONES</span>
        <span>Beyond Entertainment</span>
      </div>
    </div>
  );
}
