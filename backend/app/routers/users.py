from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db 
from app.dependencies import get_current_user
from app.models.user import User
from app.schemas.UserResponse import UserResponse
from app.schemas.user import UserUpdate
router = APIRouter(prefix="/users", tags=["Users"])


@router.get("/me", response_model=UserResponse)
def read_me(user: User = Depends(get_current_user)):
    return user

@router.patch("/me", response_model=UserResponse)
def update_me(
    payload: UserUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    data = payload.model_dump(exclude_unset=True)
    for key, value in data.items():
        setattr(current_user, key, value)
    db.commit()
    db.refresh(current_user)
    return current_user