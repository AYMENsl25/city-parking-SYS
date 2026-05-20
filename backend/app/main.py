from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import text
from app.database import get_db
from app.routers import auth, vehicles, zones, reservations, payments, violations, drivers

app = FastAPI(
    title="CityParking API",
    description="Backend for the CityParking system",
    version="1.0.0"
)

app.include_router(auth.router)
app.include_router(vehicles.router)
app.include_router(zones.router)
app.include_router(reservations.router)
app.include_router(payments.router)
app.include_router(violations.router)
app.include_router(drivers.router)

# Configure CORS so the Next.js frontend can make requests
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"], # Frontend URLs
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
async def root():
    return {"message": "Welcome to CityParking API. Visit /docs for documentation."}

@app.get("/api/test-db")
async def test_db_connection(db: AsyncSession = Depends(get_db)):
    """
    Tests the connection to the Supabase PostgreSQL database.
    """
    try:
        # We run a simple SELECT 1 to verify the connection is active
        result = await db.execute(text("SELECT 1"))
        value = result.scalar()
        return {
            "status": "success", 
            "message": "Successfully connected to Supabase PostgreSQL database!",
            "test_query_result": value
        }
    except Exception as e:
        return {
            "status": "error", 
            "message": "Failed to connect to the database. Did you update the password in the .env file?",
            "details": str(e)
        }
