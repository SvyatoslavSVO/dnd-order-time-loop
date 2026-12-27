/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  important: ".dnd-order-loop-root",
  corePlugins: {
    preflight: false
  },
  theme: {
    extend: {
      colors: {
        void: {
          950: "#050811",
          900: "#080d1a",
          800: "#0e1629",
          700: "#16213c"
        },
        order: {
          gold: "#c9a653",
          goldLight: "#e5cb85",
          goldDim: "#856a2c",
          silver: "#a8b5c9",
          crimson: "#b84552"
        }
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', "Georgia", "serif"],
        sans: ['"Inter"', "system-ui", "sans-serif"]
      },
      keyframes: {
        "spin-slow": {
          "0%": { transform: "rotate(0deg)" },
          "100%": { transform: "rotate(360deg)" }
        },
        "spin-reverse-slow": {
          "0%": { transform: "rotate(360deg)" },
          "100%": { transform: "rotate(0deg)" }
        },
        "loop-rewind": {
          "0%": { transform: "rotate(0deg) scale(0.88)", opacity: "0" },
          "20%": { opacity: "1" },
          "80%": { opacity: "1" },
          "100%": { transform: "rotate(-360deg) scale(1.06)", opacity: "0" }
        },
        "pulse-glow": {
          "0%, 100%": { opacity: "0.45" },
          "50%": { opacity: "0.95" }
        }
      },
      animation: {
        "spin-slow": "spin-slow 90s linear infinite",
        "spin-reverse-slow": "spin-reverse-slow 120s linear infinite",
        "loop-rewind": "loop-rewind 2.3s cubic-bezier(0.22, 1, 0.36, 1) forwards",
        "pulse-glow": "pulse-glow 3.5s ease-in-out infinite"
      }
    }
  },
  plugins: []
};
