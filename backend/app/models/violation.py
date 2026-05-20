from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Numeric, Boolean
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base

class Violation(Base):
    __tablename__ = "violation"

    violation_id = Column(Integer, primary_key=True, index=True)
    reservation_id = Column(Integer, ForeignKey("reservation.reservation_id"), nullable=False)
    violation_type = Column(String(50), nullable=False)
    violation_time = Column(DateTime(timezone=True), nullable=False, server_default=func.now())
    penalty_amount = Column(Numeric(10, 2), nullable=False)
    resolved = Column(Boolean, nullable=False, default=False)
    paid = Column(Boolean, nullable=False, default=False)

    reservation = relationship("Reservation", back_populates="violations")
