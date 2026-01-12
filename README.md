# Bruhlosophy 🚀

### _Aight, real talk: What's your price?_

Ever argued with your homies about some deep philosophical shit? Ever wondered what your principles are *really* worth?

Welcome to **Bruhlosophy**, the app that puts your morals on the spot and asks the realest question of all: "Aight, but how many racks would it take for you to flip?"

This ain't your grandpa's philosophy class. This is for the homies.

---

## The Vibe

The game is simple, but it ain't easy.

1.  **We Hit You With a Dilemma:** Straight-up hard choices. No easy outs.
2.  **You Pick a Side:** No cap. Lock in your answer.
3.  **You Set Your Price:** This is the real test. How much money would it take for you to betray your choice?
4.  **See How You Stack Up:** Find out if you're an Unshakeable Gigachad or a Normie with a Price. Compare your stats with the rest of the world.
5.  **Squad Up:** Add your homies, create premium crews, and see whose principles hold up under pressure.

---

## The Tech Stack (The Engine & The Body Kit)

We built this money-printing machine on a foundation of pure fire.

*   **Backend (The Engine):**
    *   **Python** with **FastAPI** for a quick and powerful API.
    *   **SQLModel** for talking to the **SQLite** database. Clean and simple.
    *   **Stripe** for handling the subscription racks.
    *   **Google AdSense** for the ad revenue.

*   **Frontend (The Body Kit):**
    *   **React** with **TypeScript** and **Vite** for a lightning-fast user experience.
    *   **Tailwind CSS** for styling that's clean and to the point.
    *   **Axios** for talking to the backend.

---

## Let's Cook: Getting Started

Wanna get this running on your own machine? Aight, bet.

### Prerequisites

*   **Python 3.10+**
*   **Node.js** and **npm**

### The Setup

Cloning the repo is just the first step. To get the environment set up right, we made a script to do the heavy lifting.

1.  **Make the Script Executable:**
    First, you gotta give the script permission to run.
    ```sh
    chmod +x setup.sh
    ```

2.  **Run the Setup Script:**
    This will create your Python virtual environment, install all the backend and frontend dependencies, and create a template `.env` file for your secrets.
    ```sh
    ./setup.sh
    ```

3.  **Fill Out Your Secrets:**
    The script created a file called `.env`. This is where you put your secret keys. Open it up and paste in your real keys from Stripe, AdSense, etc. This file is ignored by Git, so your secrets are safe.

    ```
    # Your Stripe API Keys (Keep these safe!)
    STRIPE_API_KEY="sk_test_..."
    STRIPE_WEBHOOK_SECRET="whsec_..."
    
    # Your JWT Secret Key (Make this long and random)
    SECRET_KEY="a_super_secret_random_string..."

    # Your Frontend URL
    FRONTEND_URL="http://localhost:5173"

    # Your Stripe Product Price IDs
    PRO_PRICE_ID="price_..."
    GIGACHAD_PRICE_ID="price_..."
    ```

4.  **Fire It Up:**
    You're ready to go. Start the backend and frontend servers from your IDE or from the terminal:

    *   **Backend:** `uvicorn main:app --reload`
    *   **Frontend:** `cd frontend && npm run dev`

---

## To the Moon 🌕

This is the MVP, my dogg. The foundation is built. Now it's time to take this thing to the next level.

Clone the repo, run the setup, and let's get this bread. Peace out, homie. 🚀