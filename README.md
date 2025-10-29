# CosmicBOT 🚀

<p align="center">
  <img src="public/logo.png" alt="CosmicBOT Logo" width="150">
</p>

<h3 align="center">A sleek, responsive AI chatbot powered by the Groq API, featuring a stunning glassmorphism UI.</h3>

<p align="center">
  <img alt="License" src="https://img.shields.io/badge/license-MIT-blue.svg">
  <img alt="Version" src="https://img.shields.io/badge/version-0.1.0-brightgreen.svg">
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-16-black?logo=next.js">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5-blue?logo=typescript">
</p>

## ✨ Key Features

-   **Modern Glassmorphism UI:** A beautiful, responsive interface with a space-themed background and floating glass effects.
-   **Dynamic Model Selection:** Fetches and displays available models directly from the Groq API.
-   **AI-Generated Chat Titles:** Each new conversation gets a relevant, AI-generated title.
-   **Persistent Chat History:** Conversations are saved to local storage for easy access.
-   **Chat Management:** Export chats to CSV or delete them with a confirmation.
-   **Responsive Design:** A seamless experience across desktop and mobile devices.
-   **Customizable System Prompt:** Includes developer credits and a unique AI personality ("Cosmic AI").

## 🛠️ Tech Stack

-   **Framework:** [Next.js](https://nextjs.org/)
-   **Language:** [TypeScript](https://www.typescriptlang.org/)
-   **AI:** [Groq API](https://groq.com/)
-   **Styling:** [Tailwind CSS](https://tailwindcss.com/) with [shadcn/ui](https://ui.shadcn.com/)
-   **Database:** [PostgreSQL](https://www.postgresql.org/) (for chat history, optional)

## 🚀 Getting Started

### Prerequisites

-   Node.js (v20 or later)
-   npm, yarn, or pnpm

### Installation & Setup

1.  **Clone the repository:**
    ```bash
    git clone https://github.com/your-username/cosmic-bot.git
    cd cosmic-bot
    ```

2.  **Install dependencies:**
    ```bash
    npm install
    ```

3.  **Set up environment variables:**
    Create a file named `.env.local` in the root of the project and add your API keys:
    ```env
    # Get your Groq API key from https://console.groq.com/keys
    GROQ_API_KEY="your-groq-api-key"

    # (Optional) Add your PostgreSQL connection string for chat history
    DATABASE_URL="your-database-url"
    ```

4.  **Initialize the database (optional):**
    If you've set up a `DATABASE_URL`, run this command to create the necessary tables:
    ```bash
    npm run init-db
    ```

5.  **Run the development server:**
    ```bash
    npm run dev
    ```

Open [http://localhost:3000](http://localhost:3000) in your browser to see the result.

## 📜 Available Scripts

-   `npm run dev`: Starts the development server.
-   `npm run build`: Creates a production-ready build.
-   `npm run start`: Starts the production server.
-   `npm run lint`: Lints the codebase.
-   `npm run init-db`: Initializes the database schema.

## ☁️ Deployment

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme).

Check out the [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## 📄 License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.