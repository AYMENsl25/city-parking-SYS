from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.database import get_db
from app.schemas.vehicle import VehicleCreate, VehicleResponse
from app.models.vehicle import Vehicle
from app.models.driver import Driver
from app.dependencies.auth import get_current_driver

router = APIRouter(prefix="/api/vehicles", tags=["Vehicles"])

@router.get("/my", response_model=list[VehicleResponse])
async def get_my_vehicles(current_driver: Driver = Depends(get_current_driver), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Vehicle).where(Vehicle.driver_id == current_driver.driver_id))
    return result.scalars().all()

@router.post("/", response_model=VehicleResponse, status_code=status.HTTP_201_CREATED)
async def add_vehicle(vehicle_data: VehicleCreate, current_driver: Driver = Depends(get_current_driver), db: AsyncSession = Depends(get_db)):
    # Check if plate already exists
    result = await db.execute(select(Vehicle).where(Vehicle.plate_number == vehicle_data.plate_number))
    if result.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Plate number already registered")
        
    new_vehicle = Vehicle(
        driver_id=current_driver.driver_id,
        plate_number=vehicle_data.plate_number,
        vehicle_type=vehicle_data.vehicle_type,
        color=vehicle_data.color
    )
    db.add(new_vehicle)
    await db.commit()
    await db.refresh(new_vehicle)
    return new_vehicle

@router.delete("/{vehicle_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_vehicle(vehicle_id: int, current_driver: Driver = Depends(get_current_driver), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Vehicle).where(Vehicle.vehicle_id == vehicle_id, Vehicle.driver_id == current_driver.driver_id))
    vehicle = result.scalar_one_or_none()
    
    if not vehicle:
        raise HTTPException(status_code=404, detail="Vehicle not found")
        
    await db.delete(vehicle)
    await db.commit()
    return None
