"""Auth routes: register and login."""
from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.repositories.user_repository import UserRepository
from app.schemas.user import TokenOut, UserOut, UserRegister, UserLogin
from app.services.auth_service import AuthService

router = APIRouter(prefix="/api/auth", tags=["auth"])


def _service(db: AsyncSession = Depends(get_db)) -> AuthService:
    return AuthService(UserRepository(db))


@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
async def register(payload: UserRegister, service: AuthService = Depends(_service)):
    """Register a new user account."""
    return await service.register(payload)


@router.post("/login", response_model=TokenOut)
async def login(payload: UserLogin, service: AuthService = Depends(_service)):
    """Authenticate and receive a JWT."""
    return await service.login(payload)
