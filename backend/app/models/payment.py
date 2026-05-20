from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Numeric
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base

class Payment(Base):
    __tablename__ = "payment"

    payment_id = Column(Integer, primary_key=True, index=True)
    reservation_id = Column(Integer, ForeignKey("reservation.reservation_id"), nullable=False)
    amount_paid = Column(Numeric(10, 2), nullable=False)
    payment_date = Column(DateTime(timezone=True), nullable=False, server_default=func.now())
    payment_method = Column(String(20), nullable=False) # 'card', 'mobile', 'cash'
    status = Column(String(20), nullable=False, default='paid') # 'pending', 'paid', 'failed', 'refunded'
    transaction_ref = Column(String(100))

    reservation = relationship("Reservation", back_populates="payments")
