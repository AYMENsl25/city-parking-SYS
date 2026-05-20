from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Numeric
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base

class Reservation(Base):
    __tablename__ = "reservation"

    reservation_id = Column(Integer, primary_key=True, index=True)
    vehicle_id = Column(Integer, ForeignKey("vehicle.vehicle_id"), nullable=False)
    spot_id = Column(Integer, ForeignKey("parking_spot.spot_id"), nullable=False)
    start_time = Column(DateTime(timezone=True), nullable=False)
    end_time = Column(DateTime(timezone=True), nullable=False)
    status = Column(String(20), nullable=False, default='active') # 'active', 'completed', 'cancelled', 'violated'
    total_fee = Column(Numeric(10, 2))
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    vehicle = relationship("Vehicle", back_populates="reservations")
    spot = relationship("ParkingSpot", back_populates="reservations")
    payments = relationship("Payment", back_populates="reservation")
    violations = relationship("Violation", back_populates="reservation")
