"""
AuthService — user registration and login.
Raises HTTPException so routes stay thin.
"""
from fastapi import HTTPException, status

from app.core.security import create_access_token, hash_password, verify_password
from app.models.user import User
from app.repositories.user_repository import UserRepository
from app.schemas.user import TokenOut, UserLogin, UserOut, UserRegister


class AuthService:
    def __init__(self, repo: UserRepository) -> None:
        self._repo = repo

    async def register(self, payload: UserRegister) -> UserOut:
        """
        Create a new user account.
        Rejects duplicate emails and usernames with a 409.
        """
        if await self._repo.get_by_email(payload.email):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="A user with this email already exists",
            )
        if await self._repo.get_by_username(payload.username):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Username is already taken",
            )

        user = User(
            email=payload.email,
            username=payload.username,
            hashed_password=hash_password(payload.password),
        )
        saved = await self._repo.create(user)
        return UserOut.model_validate(saved)

    async def login(self, payload: UserLogin) -> TokenOut:
        """
        Authenticate a user and return a JWT.
        Always returns 401 (never 404) to avoid user enumeration.
        """
        user = await self._repo.get_by_email(payload.email)
        if not user or not verify_password(payload.password, user.hashed_password):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password",
                headers={"WWW-Authenticate": "Bearer"},
            )
        if not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Account is disabled",
            )

        token = create_access_token(subject=user.id)
        return TokenOut(access_token=token, user=UserOut.model_validate(user))
