from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.database import get_db
from app.config import settings
from app.models.driver import Driver
from app.models.admin import Admin

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")

async def get_current_user(token: str = Depends(oauth2_scheme), db: AsyncSession = Depends(get_db)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, settings.jwt_secret, algorithms=["HS256"])
        user_id: str = payload.get("sub")
        role: str = payload.get("role")
        if user_id is None or role is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception
        
    return {"user_id": int(user_id), "role": role}

async def get_current_driver(user_data: dict = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    if user_data["role"] != "driver":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized as driver")
        
    result = await db.execute(select(Driver).where(Driver.driver_id == user_data["user_id"]))
    driver = result.scalar_one_or_none()
    
    if driver is None or not driver.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Driver account is inactive or not found")
        
    return driver

async def require_admin(user_data: dict = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    if user_data["role"] != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin privileges required")
        
    result = await db.execute(select(Admin).where(Admin.admin_id == user_data["user_id"]))
    admin = result.scalar_one_or_none()
    
    if admin is None:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin account not found")
        
    return admin
