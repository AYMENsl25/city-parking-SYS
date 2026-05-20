from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.database import get_db
from app.schemas.auth import Token, LoginRequest
from app.schemas.driver import DriverCreate, DriverResponse
from app.models.driver import Driver
from app.models.driver_phone import DriverPhone
from app.models.admin import Admin
from app.services import auth_service
from app.dependencies.auth import get_current_driver, get_current_user

router = APIRouter(prefix="/api/auth", tags=["Auth"])

@router.post("/register", response_model=DriverResponse, status_code=status.HTTP_201_CREATED)
async def register(driver_data: DriverCreate, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Driver).where(Driver.email == driver_data.email))
    if result.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Email already registered")
        
    hashed_pwd = auth_service.get_password_hash(driver_data.password)
    
    new_driver = Driver(
        full_name=driver_data.full_name,
        email=driver_data.email,
        password_hash=hashed_pwd
    )
    db.add(new_driver)
    await db.commit()
    await db.refresh(new_driver)
    
    new_phone = DriverPhone(
        driver_id=new_driver.driver_id,
        phone_number=driver_data.phone_number,
        phone_type="mobile"
    )
    db.add(new_phone)
    await db.commit()
    
    return new_driver

@router.post("/login", response_model=Token)
async def login(login_data: LoginRequest, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Driver).where(Driver.email == login_data.email))
    driver = result.scalar_one_or_none()
    
    if driver and auth_service.verify_password(login_data.password, driver.password_hash):
        access_token = auth_service.create_access_token(
            data={"sub": str(driver.driver_id), "role": "driver"}
        )
        return {"access_token": access_token, "token_type": "bearer", "role": "driver"}
        
    # Check admin table if not found in drivers
    result = await db.execute(select(Admin).where(Admin.email == login_data.email))
    admin = result.scalar_one_or_none()
    
    if admin and auth_service.verify_password(login_data.password, admin.password_hash):
        access_token = auth_service.create_access_token(
            data={"sub": str(admin.admin_id), "role": "admin"}
        )
        return {"access_token": access_token, "token_type": "bearer", "role": "admin"}

    raise HTTPException(status_code=401, detail="Invalid credentials")

@router.get("/me")
async def get_me(user_data: dict = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    if user_data["role"] == "driver":
        result = await db.execute(select(Driver).where(Driver.driver_id == user_data["user_id"]))
        driver = result.scalar_one_or_none()
        if not driver:
            raise HTTPException(status_code=404, detail="Driver profile not found")
        return {
            "id": driver.driver_id,
            "full_name": driver.full_name,
            "email": driver.email,
            "role": "driver"
        }
    else:
        result = await db.execute(select(Admin).where(Admin.admin_id == user_data["user_id"]))
        admin = result.scalar_one_or_none()
        if not admin:
            raise HTTPException(status_code=404, detail="Admin profile not found")
        return {
            "id": admin.admin_id,
            "full_name": admin.full_name,
            "email": admin.email,
            "role": "admin"
        }
