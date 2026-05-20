# CityParking Project Guide

## Part 1: Traditional MVC vs. Modern API-Driven MVC

### 1. Traditional MVC (The Monolithic Way)
In older systems (like PHP, old Django, Ruby on Rails), everything lived in **one single folder**, and the server did 100% of the work.

*   **Model:** Connected to the database.
*   **Controller:** Received the browser request (e.g., `GET /home`), asked the Model for data.
*   **View:** The Controller passed the data directly into an **HTML Template**. The server dynamically stitched the HTML and data together, generating a massive finished HTML file, and sent it to the browser.
*   **The Problem:** Every time you clicked a link or submitted a form, the entire web page had to flash white and reload. It was slow and tightly coupled. If you wanted to build a Mobile App later, you had to rewrite a large portion of the backend because mobile apps can't read HTML pages; they need raw data.

### 2. Modern MVC (Decoupled / API-Driven) - *What we are using*
Today, we split the application completely in half. The Backend and Frontend are two completely separate entities that talk to each other over the internet using **JSON**.

**The Backend (Model & Controller): FastAPI**
*   **Model:** Your SQLAlchemy Python classes mapping to the Supabase tables.
*   **Controller:** Your FastAPI routers. 
*   *Crucial Difference:* Instead of rendering an HTML page, your backend controller **only returns pure data** in JSON format. 
    *   *Example:* `{"spot": "A1", "status": "free"}`

**The Frontend (The View): Next.js / React**
*   **View:** React runs completely independently in the user's browser. It acts as a smart application on its own.
*   *How it works:* React secretly sends an HTTP request behind the scenes to your FastAPI backend, asks for the data (JSON), and dynamically updates just a small piece of the screen without ever reloading the entire page.
*   **The Benefit:** The web application feels instantly fast (like a native phone app). Furthermore, if you decide to build an iOS/Android app tomorrow, your FastAPI backend doesn't need to change at all—the mobile app will just communicate with the exact same JSON API!

---

## Part 2: How to Run the Project Locally

Since the project is now split into two separate parts (frontend and backend), you need to open **two separate terminal windows** to run the project.

### Step 1: Run the Backend (FastAPI)
Open a new terminal in your IDE and navigate to the backend folder:

```bash
# 1. Go into the backend folder
cd backend

# 2. Create a virtual environment (only needed the first time)
python -m venv venv

# 3. Activate the virtual environment
# On Windows:
.\venv\Scripts\activate
# On Mac/Linux:
# source venv/bin/activate

# 4. Install the required Python packages
pip install -r requirements.txt

# 5. Start the FastAPI server
uvicorn app.main:app --reload --port 8000
```
*Your backend API will now be running at: `http://localhost:8000`*
*You can view the auto-generated API documentation at: `http://localhost:8000/docs`*

### Step 2: Run the Frontend (Next.js/React)
Open a **second, separate terminal** in your IDE and navigate to the frontend folder:

```bash
# 1. Go into the frontend folder
cd frontend

# 2. Install the Node.js packages (if you haven't already)
npm install
# (If you prefer using pnpm based on your previous setup, use: pnpm install)

# 3. Start the Next.js development server
npm run dev
# (Or: pnpm dev)
```
*Your frontend UI will now be running at: `http://localhost:3000` (or whichever port Next.js specifies in the terminal).*

### Summary of Daily Workflow
Every time you sit down to code, you will need to:
1. Terminal 1: `cd backend` -> `.\venv\Scripts\activate` -> `uvicorn app.main:app --reload`
2. Terminal 2: `cd frontend` -> `npm run dev`
