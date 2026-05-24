module.exports = {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Palatino Linotype", "Book Antiqua", "Palatino", "serif"],
        display: ["Palatino Linotype", "Book Antiqua", "Palatino", "serif"]
      },
      boxShadow: {
        card: "0 10px 30px -20px rgba(15, 23, 42, 0.35)",
        soft: "0 8px 24px -18px rgba(15, 23, 42, 0.3)"
      },
      keyframes: {
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" }
        },
        "fade-in-up": {
          "0%": { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" }
        }
      },
      animation: {
        "fade-in": "fade-in 0.4s ease-out",
        "fade-in-up": "fade-in-up 0.5s ease-out"
      }
    }
  },
  plugins: []
};
